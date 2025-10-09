// Utility to validate UploadThing configuration
export function validateUploadThingConfig() {
  const requiredEnvVars = {
    UPLOADTHING_SECRET: process.env.UPLOADTHING_SECRET,
    UPLOADTHING_TOKEN: process.env.UPLOADTHING_TOKEN,
  };

  const missing = Object.entries(requiredEnvVars)
    .filter(([key, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Missing UploadThing environment variables:', missing);
    return false;
  }

  return true;
}

export function getUploadThingConfig() {
  return {
    secret: process.env.UPLOADTHING_SECRET,
    token: process.env.UPLOADTHING_TOKEN,
    region: process.env.UPLOADTHING_REGION || 'sea1',
    logLevel: process.env.UPLOADTHING_LOG_LEVEL || 'Debug',
  };
}