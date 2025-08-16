
import makeWASocket, { DisconnectReason, useMultiFileAuthState, ConnectionState } from '@whiskeysockets/baileys';
import { uploadAuthDir, onLoginUploadToMega } from '../storage-and-mega-helpers.js';
import { ioEmit } from '../util-io.js';
import { downloadAuthDir } from '../storage.js';

const MAX_RETRIES = 5;
const RETRY_DELAY = 5000; // 5 seconds

(async () => {
  const botId = process.env.BOT_ID;
  if (!botId) {
    console.error('BOT_ID environment variable is required');
    process.exit(1);
  }

  let retryCount = 0;
  let isReconnecting = false;

  async function createConnection() {
    try {
      // Try to download existing auth if available
      await downloadAuthDir(botId);
      
      const { state, saveCreds } = await useMultiFileAuthState(`./auth/${botId}`);
      
      const sock = makeWASocket({ 
        auth: state, 
        printQRInTerminal: false, 
        syncFullHistory: false,
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 60000,
        qrTimeout: 45000,
      });

      sock.ev.on('connection.update', async (update: Partial<ConnectionState>) => {
        const { connection, lastDisconnect, qr, pairingCode } = update;
        
        if (qr) {
          console.log(`QR code generated for bot ${botId}`);
          ioEmit(botId, { type: 'qr', qr });
        }
        
        if (pairingCode) {
          console.log(`Pairing code generated for bot ${botId}:`, pairingCode);
          ioEmit(botId, { type: 'pair_code', code: pairingCode });
        }

        if (connection === 'open') {
          console.log(`Bot ${botId} connected successfully`);
          retryCount = 0;
          isReconnecting = false;
          
          try {
            await saveCreds();
            await uploadAuthDir(botId);
            const result = await onLoginUploadToMega(botId);
            ioEmit(botId, { type: 'ready', result });
          } catch (error) {
            console.error(`Error during post-connection setup for bot ${botId}:`, error);
          }
        }

        if (connection === 'close') {
          const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
          console.log(`Bot ${botId} disconnected with code:`, statusCode);
          
          ioEmit(botId, { type: 'closed', code: statusCode });
          
          if (statusCode === DisconnectReason.loggedOut) {
            console.log(`Bot ${botId} was logged out, not reconnecting`);
            process.exit(0);
          }
          
          // Handle reconnection
          if (!isReconnecting && retryCount < MAX_RETRIES) {
            isReconnecting = true;
            retryCount++;
            console.log(`Attempting to reconnect bot ${botId} (attempt ${retryCount}/${MAX_RETRIES})`);
            
            setTimeout(() => {
              createConnection().catch(console.error);
            }, RETRY_DELAY * retryCount);
          } else if (retryCount >= MAX_RETRIES) {
            console.error(`Max retries reached for bot ${botId}, giving up`);
            process.exit(1);
          }
        }
      });

      sock.ev.on('creds.update', async () => {
        try {
          await saveCreds();
        } catch (error) {
          console.error(`Error saving credentials for bot ${botId}:`, error);
        }
      });

      import { makeWASocket, useMultiFileAuthState, DisconnectReason } from '@whiskeysockets/baileys';
import type { ConnectionState } from '@whiskeysockets/baileys';
import { downloadAuth, uploadAuth } from '../storage-and-mega-helpers.js';
import { ioEmit } from '../util-io.js';

const RETRY_DELAY = 5000; // 5 seconds

(async () => {
  const botId = process.env.BOT_ID;
  if (!botId) {
    console.error('BOT_ID environment variable is required');
    process.exit(1);
  }

  let retryCount = 0;
  let isReconnecting = false;

  async function createConnection() {
    try {
      // Try to download existing auth if available
      await downloadAuth(botId);
      
      const { state, saveCreds } = await useMultiFileAuthState(`./auth/${botId}`);
      
      const sock = makeWASocket({ 
        auth: state, 
        printQRInTerminal: false, 
        syncFullHistory: false,
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 60000,
        qrTimeout: 45000,
      });

      sock.ev.on('connection.update', async (update: Partial<ConnectionState>) => {
        const { connection, lastDisconnect, qr, pairingCode } = update;
        
        if (qr) {
          console.log(`QR code generated for bot ${botId}`);
          ioEmit(botId, { type: 'qr', qr });
        }
        
        if (pairingCode) {
          console.log(`Pairing code generated for bot ${botId}:`, pairingCode);
          ioEmit(botId, { type: 'pair_code', code: pairingCode });
        }
        
        if (connection === 'close') {
          const shouldReconnect = (lastDisconnect?.error as any)?.output?.statusCode !== DisconnectReason.loggedOut;
          console.log(`Connection closed for bot ${botId}, reconnecting:`, shouldReconnect);
          
          if (shouldReconnect && !isReconnecting) {
            isReconnecting = true;
            retryCount++;
            
            if (retryCount <= 5) {
              console.log(`Retrying connection for bot ${botId} (attempt ${retryCount})`);
              setTimeout(() => {
                isReconnecting = false;
                createConnection().catch(console.error);
              }, RETRY_DELAY * retryCount);
            } else {
              console.error(`Max retry attempts reached for bot ${botId}`);
              ioEmit(botId, { type: 'error', message: 'Max retry attempts reached' });
              process.exit(1);
            }
          } else if (!shouldReconnect) {
            console.log(`Bot ${botId} logged out, stopping process`);
            process.exit(0);
          }
        } else if (connection === 'open') {
          console.log(`Bot ${botId} connected successfully`);
          retryCount = 0;
          isReconnecting = false;
          ioEmit(botId, { type: 'connected' });
          
          // Upload auth after successful connection
          await uploadAuth(botId);
        }
      });

      sock.ev.on('creds.update', saveCreds);

      sock.ev.on('messages.upsert', async ({ messages }) => {
        try {
          const m = messages[0];
          if (!m?.message || m.key.fromMe) return;
          
          const text = m.message?.conversation || 
                      m.message?.extendedTextMessage?.text || '';
          
          if (text?.trim().toLowerCase() === '!ping') {
            await sock.sendMessage(m.key.remoteJid!, { 
              text: `🤖 Pong! Bot ${botId} is online ✅` 
            });
          }
        } catch (error) {
          console.error(`Error handling message for bot ${botId}:`, error);
        }
      });

      return sock;
    } catch (error) {
      console.error(`Error creating connection for bot ${botId}:`, error);
      throw error;
    }
  }

  // Handle graceful shutdown
  process.on('SIGTERM', () => {
    console.log(`Gracefully shutting down bot ${botId}`);
    process.exit(0);
  });

  process.on('SIGINT', () => {
    console.log(`Received SIGINT, shutting down bot ${botId}`);
    process.exit(0);
  });

  // Start the connection
  await createConnection();

})().catch(err => {
  console.error('bot-process error', err);
  process.exit(1);
});
