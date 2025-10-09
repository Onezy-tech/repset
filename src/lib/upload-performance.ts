/**
 * Upload Performance Monitor
 * Tracks and reports upload performance metrics
 */

export interface UploadMetrics {
  totalFiles: number;
  totalSize: number;
  startTime: number;
  endTime?: number;
  duration?: number;
  averageSpeed?: number;
  compressionRatio?: number;
  errors: string[];
  retryCount: number;
}

export class UploadPerformanceMonitor {
  private metrics: UploadMetrics;
  private startSizes: number[] = [];

  constructor(totalFiles: number, totalSize: number) {
    this.metrics = {
      totalFiles,
      totalSize,
      startTime: Date.now(),
      errors: [],
      retryCount: 0,
    };
  }

  recordOriginalSize(size: number) {
    this.startSizes.push(size);
  }

  recordCompressionRatio() {
    if (this.startSizes.length > 0) {
      const originalTotal = this.startSizes.reduce((sum, size) => sum + size, 0);
      this.metrics.compressionRatio = this.metrics.totalSize / originalTotal;
    }
  }

  recordError(error: string) {
    this.metrics.errors.push(error);
  }

  recordRetry() {
    this.metrics.retryCount++;
  }

  complete() {
    this.metrics.endTime = Date.now();
    this.metrics.duration = this.metrics.endTime - this.metrics.startTime;
    
    if (this.metrics.duration > 0) {
      this.metrics.averageSpeed = (this.metrics.totalSize / this.metrics.duration) * 1000; // bytes per second
    }

    this.recordCompressionRatio();
    return this.metrics;
  }

  getReport(): string {
    const metrics = this.complete();
    
    return `
Upload Performance Report:
- Files: ${metrics.totalFiles}
- Total Size: ${(metrics.totalSize / (1024 * 1024)).toFixed(2)} MB
- Duration: ${(metrics.duration || 0) / 1000}s
- Average Speed: ${metrics.averageSpeed ? (metrics.averageSpeed / (1024 * 1024)).toFixed(2) : 'N/A'} MB/s
- Compression Ratio: ${metrics.compressionRatio ? (metrics.compressionRatio * 100).toFixed(1) : 'N/A'}%
- Retries: ${metrics.retryCount}
- Errors: ${metrics.errors.length}
    `.trim();
  }

  // Performance optimization recommendations
  getOptimizationRecommendations(): string[] {
    const recommendations: string[] = [];
    const metrics = this.metrics;

    if (metrics.averageSpeed && metrics.averageSpeed < 1024 * 1024) { // Less than 1 MB/s
      recommendations.push("Consider enabling image compression to reduce upload time");
    }

    if (metrics.compressionRatio && metrics.compressionRatio > 0.8) {
      recommendations.push("Images are not being compressed effectively - check compression settings");
    }

    if (metrics.retryCount > 0) {
      recommendations.push("Upload reliability can be improved - check network connection");
    }

    if (metrics.errors.length > 0) {
      recommendations.push("Address upload errors to improve success rate");
    }

    if (metrics.totalFiles > 3) {
      recommendations.push("Consider implementing concurrent uploads for multiple files");
    }

    return recommendations;
  }
}

// Global performance tracking
export const uploadPerformanceTracker = {
  monitors: new Map<string, UploadPerformanceMonitor>(),

  start(uploadId: string, totalFiles: number, totalSize: number): UploadPerformanceMonitor {
    const monitor = new UploadPerformanceMonitor(totalFiles, totalSize);
    this.monitors.set(uploadId, monitor);
    return monitor;
  },

  get(uploadId: string): UploadPerformanceMonitor | undefined {
    return this.monitors.get(uploadId);
  },

  complete(uploadId: string): UploadMetrics | undefined {
    const monitor = this.monitors.get(uploadId);
    if (monitor) {
      const metrics = monitor.complete();
      this.monitors.delete(uploadId);
      
      // Log performance data for analytics
      if (process.env.NODE_ENV === 'development') {
        console.log(`Upload completed (${uploadId}):`, monitor.getReport());
        const recommendations = monitor.getOptimizationRecommendations();
        if (recommendations.length > 0) {
          console.log('Optimization recommendations:', recommendations);
        }
      }
      
      return metrics;
    }
    return undefined;
  },

  // Get aggregated performance stats
  getStats() {
    const allMetrics = Array.from(this.monitors.values()).map(m => m.complete());
    
    if (allMetrics.length === 0) return null;

    const totalUploads = allMetrics.length;
    const totalSize = allMetrics.reduce((sum, m) => sum + m.totalSize, 0);
    const totalDuration = allMetrics.reduce((sum, m) => sum + (m.duration || 0), 0);
    const averageSpeed = totalSize / (totalDuration / 1000); // bytes per second
    const totalErrors = allMetrics.reduce((sum, m) => sum + m.errors.length, 0);

    return {
      totalUploads,
      totalSize: (totalSize / (1024 * 1024)).toFixed(2) + ' MB',
      averageSpeed: (averageSpeed / (1024 * 1024)).toFixed(2) + ' MB/s',
      errorRate: ((totalErrors / totalUploads) * 100).toFixed(1) + '%',
    };
  },
};
