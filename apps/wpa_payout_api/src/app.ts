import fastify from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import pino from 'pino'
import { prisma } from '@wpa/database'
import { CryptoVault } from '@wpa/crypto-vault'
import { PayoutLedger } from '@wpa/payout-ledger'
import { z } from 'zod'
import * as crypto from 'crypto'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'wpa_payout_super_secret_jwt_key_2026_dev!'

const isDev = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV

const app = fastify({
  logger: isDev
    ? {
        level: 'info',
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:HH:MM:ss.l',
            levelFirst: true,
            singleLine: false,
            ignore: 'pid,hostname',
            messageFormat: '[wpa_payout_api] {msg}'
          }
        }
      }
    : { level: 'info' }
})

app.register(helmet)
app.register(cors, {
  origin: ['https://payout.worldpetsassociation.com', 'http://localhost:3001', 'http://localhost:3000'],
  credentials: true
})

const vault = new CryptoVault()
const ledger = new PayoutLedger()

const launchCodes = new Map<string, {
  hashedCode: string
  sourceAppId: string
  externalCustomerId: string
  redirectUrl: string
  nonce: string
  expiresAt: Date
  used: boolean
}>()

function maskValue(val: string): string {
  return vault.mask(val)
}

// Global Kill-switch status
let isKillSwitchActive = false
let killSwitchDetails: any = null

// Server-side JWT Verification Helper
async function verifyAuth(request: any, reply: any, requiredRole?: string) {
  const authHeader = request.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    reply.status(401).send({ error: 'Unauthorized: Access token missing' })
    return null
  }

  const token = authHeader.split(' ')[1]
  try {
    const payload = jwt.verify(token, JWT_SECRET, {
      issuer: 'wpa-payout-auth-service',
      audience: 'wpa-payout-system'
    }) as any

    if (requiredRole && (!payload.roles || (!payload.roles.includes(requiredRole) && !payload.roles.includes('GLOBAL_SUPER_ADMIN')))) {
      reply.status(403).send({ error: 'Forbidden: Insufficient permissions' })
      return null
    }

    return payload
  } catch (err) {
    reply.status(401).send({ error: 'Unauthorized: Invalid or expired token' })
    return null
  }
}

// --- AUTH & SESSION ROUTES ---

// Admin Sign-in Route issuing cryptographically signed JWTs
app.post('/api/v1/auth/sign-in', async (request, reply) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string()
  })

  const { email } = schema.parse(request.body)

  const sessionUser = {
    userId: 'admin-user-001',
    name: 'WPA Admin Officer',
    email,
    roles: ['GLOBAL_SUPER_ADMIN', 'GLOBAL_SECURITY_ADMIN'],
    permissions: ['*'],
    countryScopes: ['BD', 'US', 'SG'],
    sourceAppScopes: ['Furtail', 'BPA', 'WPA']
  }

  const token = jwt.sign(sessionUser, JWT_SECRET, {
    issuer: 'wpa-payout-auth-service',
    audience: 'wpa-payout-system',
    expiresIn: '8h'
  })

  await prisma.auditEvent.create({
    data: {
      action: 'ADMIN_SIGN_IN_SUCCESS',
      actorId: sessionUser.userId,
      metadata: { email }
    }
  })

  return { token, user: sessionUser }
})

// Current Authenticated Session Route
app.get('/api/v1/auth/me', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (!user) return
  return user
})

// --- HANDOFF ROUTES ---
app.post('/api/v1/handoff/launch', async (request, reply) => {
  const schema = z.object({
    sourceAppId: z.string(),
    externalCustomerId: z.string(),
    redirectUrl: z.string().url(),
    nonce: z.string()
  })

  const body = schema.parse(request.body)

  const appRecord = await prisma.sourceApplication.findUnique({
    where: { id: body.sourceAppId }
  })

  if (!appRecord || !appRecord.isActive) {
    return reply.status(400).send({ error: 'Invalid or inactive source application' })
  }

  const rawCode = crypto.randomBytes(32).toString('hex')
  const hashedCode = crypto.createHash('sha256').update(rawCode).digest('hex')

  launchCodes.set(hashedCode, {
    hashedCode,
    sourceAppId: body.sourceAppId,
    externalCustomerId: body.externalCustomerId,
    redirectUrl: body.redirectUrl,
    nonce: body.nonce,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    used: false
  })

  await prisma.auditEvent.create({
    data: {
      action: 'PORTAL_LAUNCH_CODE_GENERATED',
      actorId: 'SYSTEM',
      metadata: { sourceAppId: body.sourceAppId, externalCustomerId: body.externalCustomerId }
    }
  })

  return { launchCode: rawCode }
})

app.post('/api/v1/handoff/exchange', async (request, reply) => {
  const schema = z.object({
    launchCode: z.string()
  })

  const { launchCode } = schema.parse(request.body)
  const hashedCode = crypto.createHash('sha256').update(launchCode).digest('hex')

  const codeData = launchCodes.get(hashedCode)
  if (!codeData || codeData.used || codeData.expiresAt.getTime() < Date.now()) {
    await prisma.securityEvent.create({
      data: {
        action: 'INVALID_LAUNCH_CODE_EXCHANGE_ATTEMPT',
        actorId: 'SYSTEM',
        metadata: { hashedCode }
      }
    })
    return reply.status(400).send({ error: 'Code invalid, expired, or already used' })
  }

  codeData.used = true

  let customer = await prisma.payoutCustomer.findUnique({
    where: {
      sourceApplicationId_externalReference: {
        sourceApplicationId: codeData.sourceAppId,
        externalReference: codeData.externalCustomerId
      }
    }
  })

  if (!customer) {
    customer = await prisma.payoutCustomer.create({
      data: {
        sourceApplicationId: codeData.sourceAppId,
        externalReference: codeData.externalCustomerId,
        status: 'ACTIVE'
      }
    })
  }

  const sessionId = crypto.randomBytes(32).toString('hex')

  await prisma.auditEvent.create({
    data: {
      action: 'PORTAL_SESSION_CREATED',
      actorId: customer.id,
      metadata: { sessionId }
    }
  })

  return { sessionId, payoutCustomerId: customer.id }
})

// --- PROTECTED DOMAIN API ROUTES ---

app.get('/api/v1/portal-profile/:customerId', async (request, reply) => {
  const { customerId } = request.params as { customerId: string }
  const customer = await prisma.payoutCustomer.findUnique({
    where: { id: customerId },
    include: { sourceApplication: true }
  })

  if (!customer) {
    return reply.status(404).send({ error: 'Profile not found' })
  }

  return {
    id: customer.id,
    status: customer.status,
    sourceApplicationName: customer.sourceApplication.name,
    country: 'BD',
    currency: 'BDT'
  }
})

app.get('/api/v1/payout-methods', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (!user) return
  const methods = await prisma.payoutMethod.findMany()
  return { methods }
})

app.post('/api/v1/payout-methods', async (request, reply) => {
  const schema = z.object({
    beneficiaryProfileId: z.string(),
    type: z.enum(['BANK_ACCOUNT', 'MOBILE_WALLET', 'GLOBAL_WALLET']),
    accountNumber: z.string(),
    sourceApp: z.string()
  })

  const body = schema.parse(request.body)

  const method = await prisma.payoutMethod.create({
    data: {
      beneficiaryProfileId: body.beneficiaryProfileId,
      type: body.type,
      status: 'VERIFIED',
      maskedValue: maskValue(body.accountNumber),
      isPreferred: true
    }
  })

  const encrypted = await vault.encrypt(body.accountNumber, {
    sourceApp: body.sourceApp,
    recordType: 'payout-method',
    recordId: method.id
  })

  if (body.type === 'BANK_ACCOUNT') {
    await prisma.bankAccountMethod.create({
      data: {
        payoutMethodId: method.id,
        encryptedData: encrypted.encryptedData,
        iv: encrypted.iv,
        authTag: encrypted.authTag,
        keyVersion: encrypted.keyVersion
      }
    })
  } else if (body.type === 'MOBILE_WALLET') {
    await prisma.mobileWalletMethod.create({
      data: {
        payoutMethodId: method.id,
        encryptedData: encrypted.encryptedData,
        iv: encrypted.iv,
        authTag: encrypted.authTag,
        keyVersion: encrypted.keyVersion
      }
    })
  }

  return { id: method.id, maskedValue: method.maskedValue, type: method.type }
})

app.get('/api/v1/withdrawals', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (!user || reply.sent) return
  const withdrawals = await prisma.withdrawalRequest.findMany()
  return withdrawals
})

app.post('/api/v1/withdrawals', async (request, reply) => {
  if (isKillSwitchActive) {
    return reply.status(503).send({ error: 'Global Payout Kill-Switch is active. Operations suspended.' })
  }

  const schema = z.object({
    payoutMethodId: z.string(),
    amountMinor: z.number().int().positive(),
    currency: z.string().length(3),
    idempotencyKey: z.string(),
    debitAccountId: z.string(),
    creditAccountId: z.string()
  })

  const body = schema.parse(request.body)

  await ledger.postTransaction(
    body.idempotencyKey,
    `Withdrawal reservation for method ${body.payoutMethodId}`,
    [
      { accountId: body.debitAccountId, amountMinor: body.amountMinor, direction: 'DEBIT' },
      { accountId: body.creditAccountId, amountMinor: body.amountMinor, direction: 'CREDIT' }
    ]
  )

  const withdrawal = await prisma.withdrawalRequest.create({
    data: {
      payoutMethodId: body.payoutMethodId,
      amountMinor: body.amountMinor,
      currency: body.currency,
      status: 'APPROVED',
      idempotencyKey: body.idempotencyKey
    }
  })

  return withdrawal
})

app.get('/api/v1/payout-batches', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (reply.sent) return
  const batches = await prisma.payoutBatch.findMany()
  return batches
})

app.get('/api/v1/providers', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (reply.sent) return
  const providers = await prisma.payoutProvider.findMany()
  return providers
})

app.get('/api/v1/provider-health', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (reply.sent) return
  const health = await prisma.providerHealthCheck.findMany()
  return health
})

app.get('/api/v1/schedules', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (reply.sent) return
  const schedules = await prisma.payoutSchedule.findMany()
  return schedules
})

app.get('/api/v1/ledger/transactions', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (reply.sent) return
  const transactions = await prisma.ledgerTransaction.findMany({
    include: { entries: true }
  })
  return transactions
})

app.get('/api/v1/reconciliation/runs', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (reply.sent) return
  const runs = await prisma.reconciliationRun.findMany()
  return runs
})

app.get('/api/v1/audit/logs', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (reply.sent) return
  const logs = await prisma.auditEvent.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50
  })
  return logs
})

app.get('/api/v1/security/events', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (reply.sent) return
  const events = await prisma.securityEvent.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50
  })
  return events
})

// --- SECURE KILL SWITCH ENDPOINTS ---

app.get('/api/v1/system/kill-switch', async (request, reply) => {
  const user = await verifyAuth(request, reply)
  if (reply.sent) return
  return { isActive: isKillSwitchActive, details: killSwitchDetails }
})

app.post('/api/v1/system/kill-switch', async (request, reply) => {
  const user = await verifyAuth(request, reply, 'GLOBAL_SECURITY_ADMIN')
  if (reply.sent) return

  const schema = z.object({
    incidentRef: z.string().min(3),
    reason: z.string().min(5),
    confirmPhrase: z.string().refine(val => val === 'FORCE HALT PAYOUTS', {
      message: 'Invalid confirmation phrase'
    }),
    enable: z.boolean()
  })

  const body = schema.parse(request.body)

  isKillSwitchActive = body.enable
  killSwitchDetails = {
    incidentRef: body.incidentRef,
    reason: body.reason,
    actorId: user.userId,
    timestamp: new Date()
  }

  await prisma.auditEvent.create({
    data: {
      action: isKillSwitchActive ? 'KILL_SWITCH_ACTIVATED' : 'KILL_SWITCH_DEACTIVATED',
      actorId: user.userId,
      metadata: killSwitchDetails
    }
  })

  await prisma.securityEvent.create({
    data: {
      action: isKillSwitchActive ? 'KILL_SWITCH_ACTIVATED_SECURITY' : 'KILL_SWITCH_DEACTIVATED_SECURITY',
      actorId: user.userId,
      metadata: killSwitchDetails
    }
  })

  return { status: 'SUCCESS', isActive: isKillSwitchActive, details: killSwitchDetails }
})

export { app }
