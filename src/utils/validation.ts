
export function validateBotId(botId: string): boolean {
  return typeof botId === 'string' && 
         botId.length > 0 && 
         botId.length <= 50 &&
         /^[a-zA-Z0-9_-]+$/.test(botId);
}

export function validateBotName(name: string): boolean {
  return typeof name === 'string' && 
         name.trim().length > 0 && 
         name.length <= 100;
}

export function sanitizeBotName(name: string): string {
  return name.trim().replace(/[<>\"'&]/g, '');
}

export function validateEnvironmentVars(): { isValid: boolean; missing: string[] } {
  const required = ['DATABASE_URL'];
  const optional = ['JWT_SECRET', 'REDIS_URL', 'S3_BUCKET', 'MEGA_EMAIL', 'MEGA_PASSWORD'];
  
  const missing = required.filter(key => !process.env[key]);
  const warnings = optional.filter(key => !process.env[key]);
  
  if (warnings.length > 0) {
    console.warn('Optional environment variables not set:', warnings.join(', '));
  }
  
  return {
    isValid: missing.length === 0,
    missing
  };
}
