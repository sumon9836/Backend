
import fs from 'fs';
import path from 'path';
import { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { Readable } from 'stream';

const s3 = new S3Client({
  region: 'auto',
  endpoint: process.env.S3_ENDPOINT,
  credentials: process.env.S3_KEY && process.env.S3_SECRET ? {
    accessKeyId: process.env.S3_KEY,
    secretAccessKey: process.env.S3_SECRET
  } : undefined
});

export async function uploadAuthDir(botId: string): Promise<boolean> {
  try {
    if (!process.env.S3_BUCKET) {
      console.warn('S3_BUCKET not configured');
      return false;
    }
    
    const dir = path.join(process.cwd(), 'auth', botId);
    if (!fs.existsSync(dir)) {
      console.warn(`Auth directory not found: ${dir}`);
      return false;
    }
    
    const files = fs.readdirSync(dir);
    for (const f of files) {
      const filePath = path.join(dir, f);
      const Body = fs.createReadStream(filePath);
      await s3.send(new PutObjectCommand({ 
        Bucket: process.env.S3_BUCKET, 
        Key: `${botId}/${f}`, 
        Body 
      }));
    }
    
    console.log(`Successfully uploaded auth dir for bot: ${botId}`);
    return true;
  } catch (error) {
    console.error('Error uploading auth dir:', error);
    return false;
  }
}

export async function downloadAuthDir(botId: string): Promise<boolean> {
  try {
    if (!process.env.S3_BUCKET) {
      console.warn('S3_BUCKET not configured');
      return false;
    }
    
    const dir = path.join(process.cwd(), 'auth', botId);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // List objects in the bot's folder
    const listResponse = await s3.send(new ListObjectsV2Command({
      Bucket: process.env.S3_BUCKET,
      Prefix: `${botId}/`
    }));
    
    if (!listResponse.Contents || listResponse.Contents.length === 0) {
      console.warn(`No auth files found for bot: ${botId}`);
      return false;
    }
    
    // Download each file
    for (const obj of listResponse.Contents) {
      if (!obj.Key) continue;
      
      const fileName = obj.Key.replace(`${botId}/`, '');
      const filePath = path.join(dir, fileName);
      
      const response = await s3.send(new GetObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: obj.Key
      }));
      
      if (response.Body) {
        const stream = response.Body as Readable;
        const writeStream = fs.createWriteStream(filePath);
        stream.pipe(writeStream);
        
        await new Promise((resolve, reject) => {
          writeStream.on('finish', resolve);
          writeStream.on('error', reject);
        });
      }
    }
    
    console.log(`Successfully downloaded auth dir for bot: ${botId}`);
    return true;
  } catch (error) {
    console.error('Error downloading auth dir:', error);
    return false;
  }
}

export async function deleteAuthDir(botId: string): Promise<boolean> {
  try {
    if (!process.env.S3_BUCKET) return false;
    
    const listResponse = await s3.send(new ListObjectsV2Command({
      Bucket: process.env.S3_BUCKET,
      Prefix: `${botId}/`
    }));
    
    if (!listResponse.Contents || listResponse.Contents.length === 0) {
      return true;
    }
    
    // Delete each object (S3 doesn't have folder concept)
    for (const obj of listResponse.Contents) {
      if (obj.Key) {
        await s3.send(new PutObjectCommand({
          Bucket: process.env.S3_BUCKET,
          Key: obj.Key
        }));
      }
    }
    
    return true;
  } catch (error) {
    console.error('Error deleting auth dir:', error);
    return false;
  }
}
