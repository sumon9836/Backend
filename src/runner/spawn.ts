
import { fork, ChildProcess } from 'child_process';
import path from 'path';

const processes = new Map<string, ChildProcess>();

export async function spawnBot(botId: string): Promise<ChildProcess> {
  // Stop existing bot if running
  await stopBot(botId);
  
  console.log(`Starting bot ${botId}`);
  
  const child = fork(path.join(process.cwd(), 'src/runner/bot-process.ts'), [], {
    env: { ...process.env, BOT_ID: botId },
    stdio: 'pipe',
    execArgv: ['--import', 'tsx/esm']
  });
  
  processes.set(botId, child);
  
  child.on('exit', (code) => {
    console.log(`Bot ${botId} exited with code ${code}`);
    processes.delete(botId);
  });
  
  child.on('error', (error) => {
    console.error(`Bot ${botId} error:`, error);
    processes.delete(botId);
  });
  
  return child;
}

export async function stopBot(botId: string): Promise<boolean> {
  try {
    const process = processes.get(botId);
    if (!process) {
      console.log(`Bot ${botId} is not running`);
      return true;
    }
    
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        console.log(`Force killing bot ${botId}`);
        process.kill('SIGKILL');
        processes.delete(botId);
        resolve(false);
      }, 10000); // 10 second timeout
      
      process.on('exit', () => {
        clearTimeout(timeout);
        processes.delete(botId);
        console.log(`Bot ${botId} stopped gracefully`);
        resolve(true);
      });
      
      console.log(`Stopping bot ${botId}...`);
      process.kill('SIGTERM');
    });
  } catch (error) {
    console.error(`Failed to stop bot ${botId}:`, error);
    return false;
  }
}

export function getBotStatus(botId: string): 'running' | 'stopped' {
  return processes.has(botId) ? 'running' : 'stopped';
}

export function getAllRunningBots(): string[] {
  return Array.from(processes.keys());
}

export async function stopAllBots(): Promise<void> {
  const botIds = Array.from(processes.keys());
  const stopPromises = botIds.map(botId => stopBot(botId));
  await Promise.all(stopPromises);
}
