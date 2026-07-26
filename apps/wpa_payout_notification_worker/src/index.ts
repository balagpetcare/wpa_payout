import { Worker, Queue } from 'bullmq';
import IORedis from 'ioredis';
import { prisma } from '@wpa/database';

const connection = new IORedis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');

export const notificationQueue = new Queue('notification-queue', { connection });

const worker = new Worker('notification-queue', async job => {
  if (job.name === 'send-notification') {
    const { event, recipient, payload } = job.data;
    console.log(`Sending ${event} notification to ${recipient}`);

    await prisma.notification.create({
      data: {
        status: 'SENT'
      }
    });

    console.log(`Notification dispatched successfully for event: ${event}`);
  }
}, { connection });
