import { uploadAuthDir } from './storage.js';
import { uploadToMega } from './mega.js';

export { uploadAuthDir };

export async function onLoginUploadToMega(botId: string) {
  try {
    const link = await uploadToMega(botId);
    return { sessionId: botId, megaLink: link || undefined };
  } catch {
    return { sessionId: botId };
  }
}
import { uploadAuthDir, downloadAuthDir } from './storage.js';
import { uploadToMega, downloadFromMega } from './mega.js';

export async function uploadAuth(botId: string) {
  try {
    // Try cloud storage first, fallback to MEGA
    if (process.env.AWS_ACCESS_KEY_ID || process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      await uploadAuthDir(botId);
    } else if (process.env.MEGA_EMAIL && process.env.MEGA_PASSWORD) {
      await uploadToMega(botId);
    }
  } catch (error) {
    console.error(`Failed to upload auth for bot ${botId}:`, error);
  }
}

export async function downloadAuth(botId: string) {
  try {
    // Try cloud storage first, fallback to MEGA
    if (process.env.AWS_ACCESS_KEY_ID || process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      await downloadAuthDir(botId);
    } else if (process.env.MEGA_EMAIL && process.env.MEGA_PASSWORD) {
      await downloadFromMega(botId);
    }
  } catch (error) {
    console.error(`Failed to download auth for bot ${botId}:`, error);
  }
}
