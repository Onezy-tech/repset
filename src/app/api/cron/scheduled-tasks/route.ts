// src/app/api/cron/scheduled-tasks/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getScheduledEmailTasks } from '@/server/services/email/scheduledEmailTasks';

export async function POST(request: NextRequest) {
  try {
    // Check authorization header
    const authHeader = request.headers.get('authorization');
    const expectedToken = process.env.CRON_SECRET || 'your-secret-token';
    
    if (!authHeader || authHeader !== `Bearer ${expectedToken}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Run scheduled tasks
    const scheduledTasks = getScheduledEmailTasks();
    await scheduledTasks.runAllTasks();

    return NextResponse.json({ 
      success: true, 
      message: 'Scheduled tasks completed successfully',
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error running scheduled tasks:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to run scheduled tasks' 
      },
      { status: 500 }
    );
  }
}

// Health check endpoint
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'Scheduled tasks endpoint is available',
    timestamp: new Date().toISOString(),
  });
}
