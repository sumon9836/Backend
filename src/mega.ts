
import { Mega } from 'megajs';
import fs from 'fs';
import path from 'path';

export async function uploadToMega(botId: string): Promise<string | null> {
  try {
    if (!process.env.MEGA_EMAIL || !process.env.MEGA_PASSWORD) {
      console.warn('MEGA credentials not configured');
      return null;
    }
    
    const storage = await new Mega({ 
      email: process.env.MEGA_EMAIL, 
      password: process.env.MEGA_PASSWORD 
    }).ready;
    
    const dir = path.join(process.cwd(), 'auth', botId);
    if (!fs.existsSync(dir)) {
      console.warn(`Auth directory not found: ${dir}`);
      return null;
    }
    
    // Look for credential files
    const credFiles = ['creds.json', 'keys.json', 'pre-auth-info.json'];
    const existingFile = credFiles.find(f => fs.existsSync(path.join(dir, f)));
    
    if (!existingFile) {
      console.warn(`No credential files found in ${dir}`);
      return null;
    }
    
    const filePath = path.join(dir, existingFile);
    const fileName = `${botId}-${existingFile}`;
    
    console.log(`Uploading ${fileName} to MEGA...`);
    
    const file = await storage.upload(fileName, fs.createReadStream(filePath)).complete;
    const link = (file as any).link && (file as any).link();
    
    if (link) {
      console.log(`Successfully uploaded ${fileName} to MEGA`);
      return link;
    }
    
    return null;
  } catch (error) {
    console.error('Error uploading to MEGA:', error);
    return null;
  }
}

export async function downloadFromMega(botId: string, megaUrl: string): Promise<boolean> {
  try {
    if (!process.env.MEGA_EMAIL || !process.env.MEGA_PASSWORD) {
      console.warn('MEGA credentials not configured');
      return false;
    }
    
    const storage = await new Mega({ 
      email: process.env.MEGA_EMAIL, 
      password: process.env.MEGA_PASSWORD 
    }).ready;
    
    const dir = path.join(process.cwd(), 'auth', botId);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // This is a simplified implementation - you'd need to parse the MEGA URL
    // and download the specific file
    console.log(`Would download from MEGA URL: ${megaUrl} to ${dir}`);
    
    return true;
  } catch (error) {
    console.error('Error downloading from MEGA:', error);
    return false;
  }
}
