"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reconciliationQueue = void 0;
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
const database_1 = require("@wpa/database");
const connection = new ioredis_1.default(process.env.REDIS_URL || 'redis://127.0.0.1:6379');
exports.reconciliationQueue = new bullmq_1.Queue('reconciliation-queue', { connection });
const worker = new bullmq_1.Worker('reconciliation-queue', async (job) => {
    if (job.name === 'reconcile-run') {
        const { runId, date } = job.data;
        console.log(`Starting reconciliation run ${runId} for ${date}`);
        await database_1.prisma.reconciliationRun.update({
            where: { id: runId },
            data: { status: 'COMPLETED' }
        });
        await database_1.prisma.auditEvent.create({
            data: {
                action: 'RECONCILIATION_RUN_COMPLETED',
                actorId: 'RECON_WORKER',
                metadata: { runId }
            }
        });
        console.log(`Reconciliation run ${runId} completed.`);
    }
}, { connection });
worker.on('completed', job => {
    console.log(`Reconciliation job ${job.id} done.`);
});
