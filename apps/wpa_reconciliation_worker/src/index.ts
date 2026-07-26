import { Worker, Queue } from 'bullmq';
import IORedis from 'ioredis';
import { prisma } from '@wpa/database';

const connection = new IORedis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');

export const reconciliationQueue = new Queue('reconciliation-queue', { connection });

const worker = new Worker('reconciliation-queue', async job => {
  if (job.name === 'reconcile-run') {
    const { runId, date } = job.data;
    console.log(`Starting reconciliation run ${runId} for ${date}`);

    await prisma.reconciliationRun.update({
      where: { id: runId },
      data: { status: 'COMPLETED' }
    });

    await prisma.auditEvent.create({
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
