import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';

const isDev = process.env.NODE_ENV !== 'production';

let startQueue: Queue | null = null;
let stopQueue: Queue | null = null;
let startWorker: Worker | null = null;
let stopWorker: Worker | null = null;

if (!isDev) {
  const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: null, // required for BullMQ
  });

  startQueue = new Queue('bot-start', { connection });
  stopQueue = new Queue('bot-stop', { connection });

  startWorker = new Worker(
    'bot-start',
    async (job: Job) => {
      const { botId } = job.data as { botId: string };
      const { spawnBot } = await import('./runner/spawn.js');
      await spawnBot(botId);
    },
    { connection }
  );

  stopWorker = new Worker(
    'bot-stop',
    async (job: Job) => {
      const { botId } = job.data as { botId: string };
      const { stopBot } = await import('./runner/spawn.js');
      await stopBot(botId);
    },
    { connection }
  );

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    await startWorker?.close();
    await stopWorker?.close();
    await connection.quit();
  });
}

export { startQueue, stopQueue, startWorker, stopWorker };