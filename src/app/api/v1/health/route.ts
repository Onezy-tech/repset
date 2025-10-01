import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Simple health check endpoint
    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'RepSet Platform API',
      version: '1.0.0'
    });

  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Internal server error'
    }, { status: 500 });
  }
}