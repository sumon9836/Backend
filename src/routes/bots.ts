
import { Router } from 'express';
import { prisma } from '../prisma.js';
import { startQueue, stopQueue } from '../queues.js';
import type { AuthenticatedRequest, ApiResponse, Bot } from '../types.js';

const r = Router();

r.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user.id;
    const bots = await prisma.bot.findMany({ 
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json({
      ok: true,
      data: bots
    } as ApiResponse<Bot[]>);
  } catch (error) {
    console.error('Error fetching bots:', error);
    res.status(500).json({
      ok: false,
      error: 'Failed to fetch bots'
    } as ApiResponse);
  }
});

r.post('/:id/start', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    // Verify bot belongs to user
    const bot = await prisma.bot.findFirst({
      where: { id, userId }
    });
    
    if (!bot) {
      return res.status(404).json({
        ok: false,
        error: 'Bot not found'
      } as ApiResponse);
    }
    
    await startQueue.add('start', { botId: id }, { 
      jobId: id, 
      removeOnComplete: true, 
      removeOnFail: true,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000
      }
    });
    
    res.json({
      ok: true,
      data: { message: 'Bot start request queued' }
    } as ApiResponse);
  } catch (error) {
    console.error('Error starting bot:', error);
    res.status(500).json({
      ok: false,
      error: 'Failed to start bot'
    } as ApiResponse);
  }
});

r.post('/:id/stop', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    // Verify bot belongs to user
    const bot = await prisma.bot.findFirst({
      where: { id, userId }
    });
    
    if (!bot) {
      return res.status(404).json({
        ok: false,
        error: 'Bot not found'
      } as ApiResponse);
    }
    
    await stopQueue.add('stop', { botId: id }, { 
      jobId: id, 
      removeOnComplete: true, 
      removeOnFail: true 
    });
    
    res.json({
      ok: true,
      data: { message: 'Bot stop request queued' }
    } as ApiResponse);
  } catch (error) {
    console.error('Error stopping bot:', error);
    res.status(500).json({
      ok: false,
      error: 'Failed to stop bot'
    } as ApiResponse);
  }
});

r.delete('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const bot = await prisma.bot.findFirst({
      where: { id, userId }
    });
    
    if (!bot) {
      return res.status(404).json({
        ok: false,
        error: 'Bot not found'
      } as ApiResponse);
    }
    
    // Stop bot first if running
    await stopQueue.add('stop', { botId: id }, { 
      jobId: `stop-${id}`, 
      removeOnComplete: true, 
      removeOnFail: true 
    });
    
    // Delete from database
    await prisma.bot.delete({ where: { id } });
    
    res.json({
      ok: true,
      data: { message: 'Bot deleted successfully' }
    } as ApiResponse);
  } catch (error) {
    console.error('Error deleting bot:', error);
    res.status(500).json({
      ok: false,
      error: 'Failed to delete bot'
    } as ApiResponse);
  }
});

export default r;
