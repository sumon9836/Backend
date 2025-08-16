
import { Router } from 'express';
import { prisma } from '../prisma.js';
import { startQueue } from '../queues.js';
import type { AuthenticatedRequest, ApiResponse, Bot } from '../types.js';

const r = Router();

r.post('/create', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user.id;
    const { name } = req.body;
    
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({
        ok: false,
        error: 'Bot name is required'
      } as ApiResponse);
    }
    
    if (name.length > 100) {
      return res.status(400).json({
        ok: false,
        error: 'Bot name must be less than 100 characters'
      } as ApiResponse);
    }
    
    const bot = await prisma.bot.create({ 
      data: { 
        userId, 
        name: name.trim()
      } 
    });
    
    res.status(201).json({
      ok: true,
      data: bot
    } as ApiResponse<Bot>);
  } catch (error) {
    console.error('Error creating bot:', error);
    res.status(500).json({
      ok: false,
      error: 'Failed to create bot'
    } as ApiResponse);
  }
});

r.post('/:botId/start', async (req: AuthenticatedRequest, res) => {
  try {
    const botId = req.params.botId;
    const userId = req.user.id;
    
    if (!botId || typeof botId !== 'string') {
      return res.status(400).json({
        ok: false,
        error: 'Invalid bot ID'
      } as ApiResponse);
    }
    
    // Verify bot exists and belongs to user
    const bot = await prisma.bot.findFirst({
      where: { id: botId, userId }
    });
    
    if (!bot) {
      return res.status(404).json({
        ok: false,
        error: 'Bot not found'
      } as ApiResponse);
    }
    
    await startQueue.add('start', { botId }, { 
      jobId: botId, 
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
      data: { message: 'Bot pairing started' }
    } as ApiResponse);
  } catch (error) {
    console.error('Error starting bot pairing:', error);
    res.status(500).json({
      ok: false,
      error: 'Failed to start bot pairing'
    } as ApiResponse);
  }
});

export default r;
