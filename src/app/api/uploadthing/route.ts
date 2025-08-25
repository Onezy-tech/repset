import { createRouteHandler } from "uploadthing/next";

import { ourFileRouter } from "./core";

// Valid UploadThing log levels: "Debug", "Info", "Warning", "Error", "Fatal", "Trace", "All", "None"
const getLogLevel = () => {
  const envLogLevel = process.env.UPLOADTHING_LOG_LEVEL;
  const isDev = process.env.NODE_ENV === "development";
  
  // Map common log level values to UploadThing's expected format
  switch (envLogLevel?.toLowerCase()) {
    case "debug":
      return "Debug";
    case "info":
      return "Info";
    case "warn":
    case "warning":
      return "Warning";
    case "error":
      return "Error";
    case "fatal":
      return "Fatal";
    case "trace":
      return "Trace";
    case "all":
      return "All";
    case "none":
      return "None";
    default:
      return isDev ? "Debug" : "Info";
  }
};

// Export routes for Next App Router
export const { GET, POST } = createRouteHandler({
  router: ourFileRouter,

  // Apply custom config for better performance
  config: {
    // For development, we need to ensure the callback URL is accessible
    // Either use the ngrok URL if it's working, or let UploadThing auto-detect
    callbackUrl: process.env.NODE_ENV === "development" 
      ? process.env.NEXTAUTH_URL ? `${process.env.NEXTAUTH_URL}/api/uploadthing` : undefined
      : process.env.NEXTAUTH_URL ? `${process.env.NEXTAUTH_URL}/api/uploadthing` : undefined,
    
    // Configure for better performance - use proper log level values
    logLevel: getLogLevel(),
    
    // For development, we might need to disable some validations
    isDev: process.env.NODE_ENV === "development",
  },
});
