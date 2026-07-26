"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationQueue = void 0;
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
const database_1 = require("@wpa/database");
const connection = new ioredis_1.default(process.env.REDIS_URL || 'redis://127.0.0.1:6379');
exports.notificationQueue = new bullmq_1.Queue('notification-queue', { connection });
const worker = new bullmq_1.Worker('notification-queue', async (job) => {
    if (job.name === 'send-notification') {
        const { event, recipient, payload } = job.data;
        console.log(`Sending ${event} notification to ${recipient}`);
        await database_1.prisma.notification.create({
            data: {
                status: 'SENT'
            }
        });
        console.log(`Notification dispatched successfully for event: ${event}`);
    }
}, { connection });
