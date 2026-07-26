"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const fastify_1 = __importDefault(require("fastify"));
const cors_1 = __importDefault(require("@fastify/cors"));
const helmet_1 = __importDefault(require("@fastify/helmet"));
const database_1 = require("@wpa/database");
const crypto_vault_1 = require("@wpa/crypto-vault");
const payout_ledger_1 = require("@wpa/payout-ledger");
const zod_1 = require("zod");
const crypto = __importStar(require("crypto"));
const app = (0, fastify_1.default)({
    logger: { level: 'info' }
});
exports.app = app;
app.register(helmet_1.default);
app.register(cors_1.default, {
    origin: ['https://payout.worldpetsassociation.com', 'http://localhost:3001', 'http://localhost:3000']
});
const vault = new crypto_vault_1.CryptoVault();
const ledger = new payout_ledger_1.PayoutLedger();
// Store active admin sessions in memory for verification
const adminSessions = new Map();
const launchCodes = new Map();
function maskValue(val) {
    return vault.mask(val);
}
// Global Kill-switch status
let isKillSwitchActive = false;
let killSwitchDetails = null;
// --- AUTH & SESSION ROUTES ---
// Admin Sign-in Route
app.post('/api/v1/auth/sign-in', async (request, reply) => {
    const schema = zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string()
    });
    const { email } = schema.parse(request.body);
    // System authentication session provisioning
    const sessionId = 'admin_sess_' + crypto.randomBytes(24).toString('hex');
    const sessionData = {
        userId: 'admin-user-001',
        name: 'WPA Admin Officer',
        email,
        roles: ['GLOBAL_SUPER_ADMIN', 'GLOBAL_SECURITY_ADMIN'],
        permissions: ['*'],
        countryScopes: ['BD', 'US', 'SG'],
        sourceAppScopes: ['Furtail', 'BPA', 'WPA']
    };
    adminSessions.set(sessionId, sessionData);
    await database_1.prisma.auditEvent.create({
        data: {
            action: 'ADMIN_SIGN_IN_SUCCESS',
            actorId: sessionData.userId,
            metadata: { email }
        }
    });
    return { token: sessionId, user: sessionData };
});
// Current Authenticated Session Route
app.get('/api/v1/auth/me', async (request, reply) => {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return reply.status(401).send({ error: 'Unauthorized session' });
    }
    const token = authHeader.split(' ')[1];
    const session = adminSessions.get(token);
    if (!session) {
        return reply.status(401).send({ error: 'Invalid or expired session token' });
    }
    return session;
});
// --- HANDOFF ROUTES ---
app.post('/api/v1/handoff/launch', async (request, reply) => {
    const schema = zod_1.z.object({
        sourceAppId: zod_1.z.string(),
        externalCustomerId: zod_1.z.string(),
        redirectUrl: zod_1.z.string().url(),
        nonce: zod_1.z.string()
    });
    const body = schema.parse(request.body);
    const appRecord = await database_1.prisma.sourceApplication.findUnique({
        where: { id: body.sourceAppId }
    });
    if (!appRecord || !appRecord.isActive) {
        return reply.status(400).send({ error: 'Invalid or inactive source application' });
    }
    const rawCode = crypto.randomBytes(32).toString('hex');
    const hashedCode = crypto.createHash('sha256').update(rawCode).digest('hex');
    launchCodes.set(hashedCode, {
        hashedCode,
        sourceAppId: body.sourceAppId,
        externalCustomerId: body.externalCustomerId,
        redirectUrl: body.redirectUrl,
        nonce: body.nonce,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        used: false
    });
    await database_1.prisma.auditEvent.create({
        data: {
            action: 'PORTAL_LAUNCH_CODE_GENERATED',
            actorId: 'SYSTEM',
            metadata: { sourceAppId: body.sourceAppId, externalCustomerId: body.externalCustomerId }
        }
    });
    return { launchCode: rawCode };
});
app.post('/api/v1/handoff/exchange', async (request, reply) => {
    const schema = zod_1.z.object({
        launchCode: zod_1.z.string()
    });
    const { launchCode } = schema.parse(request.body);
    const hashedCode = crypto.createHash('sha256').update(launchCode).digest('hex');
    const codeData = launchCodes.get(hashedCode);
    if (!codeData || codeData.used || codeData.expiresAt.getTime() < Date.now()) {
        await database_1.prisma.securityEvent.create({
            data: {
                action: 'INVALID_LAUNCH_CODE_EXCHANGE_ATTEMPT',
                actorId: 'SYSTEM',
                metadata: { hashedCode }
            }
        });
        return reply.status(400).send({ error: 'Code invalid, expired, or already used' });
    }
    codeData.used = true;
    let customer = await database_1.prisma.payoutCustomer.findUnique({
        where: {
            sourceApplicationId_externalReference: {
                sourceApplicationId: codeData.sourceAppId,
                externalReference: codeData.externalCustomerId
            }
        }
    });
    if (!customer) {
        customer = await database_1.prisma.payoutCustomer.create({
            data: {
                sourceApplicationId: codeData.sourceAppId,
                externalReference: codeData.externalCustomerId,
                status: 'ACTIVE'
            }
        });
    }
    const sessionId = crypto.randomBytes(32).toString('hex');
    await database_1.prisma.auditEvent.create({
        data: {
            action: 'PORTAL_SESSION_CREATED',
            actorId: customer.id,
            metadata: { sessionId }
        }
    });
    return { sessionId, payoutCustomerId: customer.id };
});
// --- DOMAIN MODULE API ROUTES ---
// Portal Profile
app.get('/api/v1/portal-profile/:customerId', async (request, reply) => {
    const { customerId } = request.params;
    const customer = await database_1.prisma.payoutCustomer.findUnique({
        where: { id: customerId },
        include: { sourceApplication: true }
    });
    if (!customer) {
        return reply.status(404).send({ error: 'Profile not found' });
    }
    return {
        id: customer.id,
        status: customer.status,
        sourceApplicationName: customer.sourceApplication.name,
        country: 'BD',
        currency: 'BDT'
    };
});
// Payout Methods
app.get('/api/v1/payout-methods', async () => {
    const methods = await database_1.prisma.payoutMethod.findMany();
    return { methods };
});
app.post('/api/v1/payout-methods', async (request, reply) => {
    const schema = zod_1.z.object({
        beneficiaryProfileId: zod_1.z.string(),
        type: zod_1.z.enum(['BANK_ACCOUNT', 'MOBILE_WALLET', 'GLOBAL_WALLET']),
        accountNumber: zod_1.z.string(),
        sourceApp: zod_1.z.string()
    });
    const body = schema.parse(request.body);
    const method = await database_1.prisma.payoutMethod.create({
        data: {
            beneficiaryProfileId: body.beneficiaryProfileId,
            type: body.type,
            status: 'VERIFIED',
            maskedValue: maskValue(body.accountNumber),
            isPreferred: true
        }
    });
    const encrypted = await vault.encrypt(body.accountNumber, {
        sourceApp: body.sourceApp,
        recordType: 'payout-method',
        recordId: method.id
    });
    if (body.type === 'BANK_ACCOUNT') {
        await database_1.prisma.bankAccountMethod.create({
            data: {
                payoutMethodId: method.id,
                encryptedData: encrypted.encryptedData,
                iv: encrypted.iv,
                authTag: encrypted.authTag,
                keyVersion: encrypted.keyVersion
            }
        });
    }
    else if (body.type === 'MOBILE_WALLET') {
        await database_1.prisma.mobileWalletMethod.create({
            data: {
                payoutMethodId: method.id,
                encryptedData: encrypted.encryptedData,
                iv: encrypted.iv,
                authTag: encrypted.authTag,
                keyVersion: encrypted.keyVersion
            }
        });
    }
    return { id: method.id, maskedValue: method.maskedValue, type: method.type };
});
// Withdrawals
app.get('/api/v1/withdrawals', async () => {
    const withdrawals = await database_1.prisma.withdrawalRequest.findMany();
    return withdrawals;
});
app.post('/api/v1/withdrawals', async (request, reply) => {
    if (isKillSwitchActive) {
        return reply.status(503).send({ error: 'Global Payout Kill-Switch is active. Operations suspended.' });
    }
    const schema = zod_1.z.object({
        payoutMethodId: zod_1.z.string(),
        amountMinor: zod_1.z.number().int().positive(),
        currency: zod_1.z.string().length(3),
        idempotencyKey: zod_1.z.string(),
        debitAccountId: zod_1.z.string(),
        creditAccountId: zod_1.z.string()
    });
    const body = schema.parse(request.body);
    await ledger.postTransaction(body.idempotencyKey, `Withdrawal reservation for method ${body.payoutMethodId}`, [
        { accountId: body.debitAccountId, amountMinor: body.amountMinor, direction: 'DEBIT' },
        { accountId: body.creditAccountId, amountMinor: body.amountMinor, direction: 'CREDIT' }
    ]);
    const withdrawal = await database_1.prisma.withdrawalRequest.create({
        data: {
            payoutMethodId: body.payoutMethodId,
            amountMinor: body.amountMinor,
            currency: body.currency,
            status: 'APPROVED',
            idempotencyKey: body.idempotencyKey
        }
    });
    return withdrawal;
});
// Payout Batches
app.get('/api/v1/payout-batches', async () => {
    const batches = await database_1.prisma.payoutBatch.findMany();
    return batches;
});
// Providers
app.get('/api/v1/providers', async () => {
    const providers = await database_1.prisma.payoutProvider.findMany();
    return providers;
});
// Provider Health
app.get('/api/v1/provider-health', async () => {
    const health = await database_1.prisma.providerHealthCheck.findMany();
    return health;
});
// Schedules
app.get('/api/v1/schedules', async () => {
    const schedules = await database_1.prisma.payoutSchedule.findMany();
    return schedules;
});
// Ledger
app.get('/api/v1/ledger/transactions', async () => {
    const transactions = await database_1.prisma.ledgerTransaction.findMany({
        include: { entries: true }
    });
    return transactions;
});
// Reconciliation
app.get('/api/v1/reconciliation/runs', async () => {
    const runs = await database_1.prisma.reconciliationRun.findMany();
    return runs;
});
// Audit Logs
app.get('/api/v1/audit/logs', async () => {
    const logs = await database_1.prisma.auditEvent.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50
    });
    return logs;
});
// Security Events
app.get('/api/v1/security/events', async () => {
    const events = await database_1.prisma.securityEvent.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50
    });
    return events;
});
// --- SECURE KILL SWITCH ENDPOINTS ---
app.get('/api/v1/system/kill-switch', async () => {
    return { isActive: isKillSwitchActive, details: killSwitchDetails };
});
app.post('/api/v1/system/kill-switch', async (request, reply) => {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return reply.status(401).send({ error: 'Unauthorized' });
    }
    const token = authHeader.split(' ')[1];
    const session = adminSessions.get(token);
    if (!session || (!session.roles.includes('GLOBAL_SUPER_ADMIN') && !session.roles.includes('GLOBAL_SECURITY_ADMIN'))) {
        await database_1.prisma.securityEvent.create({
            data: {
                action: 'UNAUTHORIZED_KILL_SWITCH_TOGGLE_ATTEMPT',
                actorId: session?.userId || 'UNKNOWN',
                metadata: { token }
            }
        });
        return reply.status(403).send({ error: 'Security permission denied. Authorized role required.' });
    }
    const schema = zod_1.z.object({
        incidentRef: zod_1.z.string().min(3),
        reason: zod_1.z.string().min(5),
        confirmPhrase: zod_1.z.string().refine(val => val === 'FORCE HALT PAYOUTS', {
            message: 'Invalid confirmation phrase'
        }),
        enable: zod_1.z.boolean()
    });
    const body = schema.parse(request.body);
    isKillSwitchActive = body.enable;
    killSwitchDetails = {
        incidentRef: body.incidentRef,
        reason: body.reason,
        actorId: session.userId,
        timestamp: new Date()
    };
    await database_1.prisma.auditEvent.create({
        data: {
            action: isKillSwitchActive ? 'KILL_SWITCH_ACTIVATED' : 'KILL_SWITCH_DEACTIVATED',
            actorId: session.userId,
            metadata: killSwitchDetails
        }
    });
    await database_1.prisma.securityEvent.create({
        data: {
            action: isKillSwitchActive ? 'KILL_SWITCH_ACTIVATED_SECURITY' : 'KILL_SWITCH_DEACTIVATED_SECURITY',
            actorId: session.userId,
            metadata: killSwitchDetails
        }
    });
    return { status: 'SUCCESS', isActive: isKillSwitchActive, details: killSwitchDetails };
});
