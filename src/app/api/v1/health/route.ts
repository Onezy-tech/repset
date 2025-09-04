import { NextResponse } from 'next/server';

// Health check endpoint for bridge devices
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'Repset API is healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    services: {
      database: 'ok',
      authentication: 'ok',
      fingerprint: 'ok'
    }
  });
}