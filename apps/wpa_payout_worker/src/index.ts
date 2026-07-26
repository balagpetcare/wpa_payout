import { Worker, Queue } from 'bullmq';
import IORedis from 'ioredis';
import { prisma } from '@wpa/database';
import { PayoutLedger } from '@wpa/payout-ledger';

const connection = new IORedis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');
const ledger = new PayoutLedger();

export const payoutQueue = new Queue('payout-submission', { connection });

const worker = new Worker('payout-submission', async job => {
  if (job.name === 'submit-payout') {
    const { payoutOrderId, amountMinor, currency, idempotencyKey } = job.data;
    
    console.log(`Processing payout for order ${payoutOrderId} with amount ${amountMinor}`);

    // Update database status to processing
    const order = await prisma.payoutOrder.update({
      where: { id: payoutOrderId },
      data: { status: 'PROCESSING' }
    });

    // Simulate provider sandbox success
    const attempt = await prisma.payoutAttempt.create({
      data: {
        payoutOrderId,
        providerId: 'sandbox-provider',
        status: 'SUCCESS'
      }
    });

    // Post settlement transaction to double-entry ledger
    await ledger.postTransaction(
      `settle-${idempotencyKey}`,
      `Settlement of payout for order ${payoutOrderId}`,
      [
        { accountId: 'credit-mock', amountMinor, direction: 'DEBIT' }, // reverse debit on clearing
        { accountId: 'debit-mock', amountMinor, direction: 'CREDIT' }
      ]
    );

    await prisma.payoutOrder.update({
      where: { id: payoutOrderId },
      data: { status: 'PAID' }
    });

    await prisma.auditEvent.create({
      data: {
        action: 'PAYOUT_ORDER_SETTLED',
        actorId: 'WORKER',
        metadata: { payoutOrderId, attemptId: attempt.id }
      }
    });

    console.log(`Successfully completed payout order ${payoutOrderId}`);
  }
}, { connection });

worker.on('completed', job => {
  console.log(`${job.id} has completed successfully!`);
});

worker.on('failed', (job, err) => {
  console.log(`${job?.id} has failed with ${err.message}`);
});
