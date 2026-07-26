"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.payoutQueue = void 0;
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
const database_1 = require("@wpa/database");
const payout_ledger_1 = require("@wpa/payout-ledger");
const connection = new ioredis_1.default(process.env.REDIS_URL || 'redis://127.0.0.1:6379');
const ledger = new payout_ledger_1.PayoutLedger();
exports.payoutQueue = new bullmq_1.Queue('payout-submission', { connection });
const worker = new bullmq_1.Worker('payout-submission', async (job) => {
    if (job.name === 'submit-payout') {
        const { payoutOrderId, amountMinor, currency, idempotencyKey } = job.data;
        console.log(`Processing payout for order ${payoutOrderId} with amount ${amountMinor}`);
        // Update database status to processing
        const order = await database_1.prisma.payoutOrder.update({
            where: { id: payoutOrderId },
            data: { status: 'PROCESSING' }
        });
        // Simulate provider sandbox success
        const attempt = await database_1.prisma.payoutAttempt.create({
            data: {
                payoutOrderId,
                providerId: 'sandbox-provider',
                status: 'SUCCESS'
            }
        });
        // Post settlement transaction to double-entry ledger
        await ledger.postTransaction(`settle-${idempotencyKey}`, `Settlement of payout for order ${payoutOrderId}`, [
            { accountId: 'credit-mock', amountMinor, direction: 'DEBIT' }, // reverse debit on clearing
            { accountId: 'debit-mock', amountMinor, direction: 'CREDIT' }
        ]);
        await database_1.prisma.payoutOrder.update({
            where: { id: payoutOrderId },
            data: { status: 'PAID' }
        });
        await database_1.prisma.auditEvent.create({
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
