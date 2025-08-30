"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Activity, 
  Clock, 
  Database, 
  Wifi, 
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Zap
} from "lucide-react";

interface PerformanceMetrics {
  // Rendering performance
  renderTime: number;
  messageCount: number;
  virtualizedItems: number;
  
  // Memory usage
  memoryUsage: number;
  cacheSize: number;
  cacheHitRate: number;
  
  // Network performance
  connectionLatency: number;
  messageDeliveryTime: number;
  reconnectCount: number;
  
  // Real-time performance
  typingLatency: number;
  messageProcessingTime: number;
  batchSize: number;
  
  // File handling
  fileLoadTime: number;
  fileCacheHits: number;
  
  // Browser performance
  fps: number;
  jsHeapSize?: number;
  domNodes?: number;
}

interface PerformanceMonitorProps {
  messageCount: number;
  cacheStats?: any;
  connectionStatus: string;
  isVisible?: boolean;
  onOptimizationSuggestion?: (suggestions: string[]) => void;
}

// Performance measurement utilities
const measureRenderTime = (callback: () => void): number => {
  const start = performance.now();
  callback();
  return performance.now() - start;
};

const getMemoryInfo = () => {
  // @ts-ignore
  return (performance as any).memory || null;
};

const getFPS = (): Promise<number> => {
  return new Promise((resolve) => {
    let frames = 0;
    const startTime = performance.now();
    
    const countFrame = () => {
      frames++;
      if (performance.now() - startTime < 1000) {
        requestAnimationFrame(countFrame);
      } else {
        resolve(frames);
      }
    };
    
    requestAnimationFrame(countFrame);
  });
};

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  messageCount,
  cacheStats,
  connectionStatus,
  isVisible = false,
  onOptimizationSuggestion
}) => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    renderTime: 0,
    messageCount: 0,
    virtualizedItems: 0,
    memoryUsage: 0,
    cacheSize: 0,
    cacheHitRate: 0,
    connectionLatency: 0,
    messageDeliveryTime: 0,
    reconnectCount: 0,
    typingLatency: 0,
    messageProcessingTime: 0,
    batchSize: 0,
    fileLoadTime: 0,
    fileCacheHits: 0,
    fps: 60
  });

  const [isMonitoring, setIsMonitoring] = useState(false);
  const [performanceHistory, setPerformanceHistory] = useState<PerformanceMetrics[]>([]);
  const metricsIntervalRef = useRef<NodeJS.Timeout>();
  const renderTimeRef = useRef<number[]>([]);
  const lastMeasurementRef = useRef<number>(Date.now());

  // Measure current performance metrics
  const measureMetrics = useCallback(async () => {
    const memoryInfo = getMemoryInfo();
    const currentFPS = await getFPS();
    
    // Calculate average render time from recent measurements
    const avgRenderTime = renderTimeRef.current.length > 0
      ? renderTimeRef.current.reduce((a, b) => a + b, 0) / renderTimeRef.current.length
      : 0;

    const newMetrics: PerformanceMetrics = {
      renderTime: avgRenderTime,
      messageCount,
      virtualizedItems: Math.min(messageCount, 20), // Assuming 20 visible items in viewport
      
      memoryUsage: memoryInfo ? memoryInfo.usedJSHeapSize / (1024 * 1024) : 0,
      cacheSize: cacheStats?.size || 0,
      cacheHitRate: cacheStats?.hitRate || 0,
      
      connectionLatency: measureConnectionLatency(),
      messageDeliveryTime: 0, // Would be measured during actual message sending
      reconnectCount: 0, // Would be tracked by connection manager
      
      typingLatency: 0, // Would be measured during typing events
      messageProcessingTime: 0, // Would be measured during message processing
      batchSize: 0, // Would be provided by batching system
      
      fileLoadTime: 0, // Would be measured during file operations
      fileCacheHits: 0, // Would be provided by file cache
      
      fps: currentFPS,
      jsHeapSize: memoryInfo?.usedJSHeapSize,
      domNodes: document.querySelectorAll('*').length
    };

    setMetrics(newMetrics);
    
    // Keep history for trend analysis
    setPerformanceHistory(prev => {
      const newHistory = [...prev, newMetrics];
      return newHistory.slice(-20); // Keep last 20 measurements
    });

    // Clear render time measurements
    renderTimeRef.current = [];
  }, [messageCount, cacheStats]);

  // Measure connection latency
  const measureConnectionLatency = (): number => {
    // This would typically ping the server
    // For now, return a simulated value based on connection status
    switch (connectionStatus) {
      case 'connected': return Math.random() * 50 + 10; // 10-60ms
      case 'connecting': return Math.random() * 200 + 100; // 100-300ms
      case 'disconnected': return 0;
      case 'error': return 1000;
      default: return 0;
    }
  };

  // Add render time measurement
  const addRenderTimeMeasurement = useCallback((time: number) => {
    renderTimeRef.current.push(time);
    
    // Keep only recent measurements
    if (renderTimeRef.current.length > 10) {
      renderTimeRef.current = renderTimeRef.current.slice(-10);
    }
  }, []);

  // Generate optimization suggestions
  const generateSuggestions = useCallback((): string[] => {
    const suggestions: string[] = [];
    
    if (metrics.renderTime > 16) { // 60fps = 16.67ms per frame
      suggestions.push('Consider enabling message virtualization for better rendering performance');
    }
    
    if (metrics.memoryUsage > 100) { // 100MB
      suggestions.push('Memory usage is high, consider implementing message cleanup');
    }
    
    if (metrics.cacheHitRate < 80) {
      suggestions.push('Cache hit rate is low, consider adjusting cache size or TTL');
    }
    
    if (metrics.connectionLatency > 200) {
      suggestions.push('High connection latency detected, check network conditions');
    }
    
    if (metrics.fps < 30) {
      suggestions.push('Low FPS detected, consider reducing visual effects or message count');
    }
    
    if (metrics.messageCount > 1000 && !metrics.virtualizedItems) {
      suggestions.push('Large message count detected, virtualization is recommended');
    }

    return suggestions;
  }, [metrics]);

  // Get performance status
  const getPerformanceStatus = (): { status: 'good' | 'warning' | 'critical'; color: string; icon: React.ReactNode } => {
    const issues = generateSuggestions().length;
    
    if (issues === 0) {
      return { status: 'good', color: 'text-green-600', icon: <CheckCircle className="w-4 h-4" /> };
    } else if (issues <= 2) {
      return { status: 'warning', color: 'text-yellow-600', icon: <AlertTriangle className="w-4 h-4" /> };
    } else {
      return { status: 'critical', color: 'text-red-600', icon: <AlertTriangle className="w-4 h-4" /> };
    }
  };

  // Calculate performance trends
  const getPerformanceTrend = (metric: keyof PerformanceMetrics): 'up' | 'down' | 'stable' => {
    if (performanceHistory.length < 2) return 'stable';
    
    const recent = performanceHistory.slice(-5);
    const older = performanceHistory.slice(-10, -5);
    
    if (recent.length === 0 || older.length === 0) return 'stable';
    
    const recentAvg = recent.reduce((sum, m) => sum + (m[metric] as number), 0) / recent.length;
    const olderAvg = older.reduce((sum, m) => sum + (m[metric] as number), 0) / older.length;
    
    const change = ((recentAvg - olderAvg) / olderAvg) * 100;
    
    if (Math.abs(change) < 5) return 'stable';
    return change > 0 ? 'up' : 'down';
  };

  // Start/stop monitoring
  const toggleMonitoring = useCallback(() => {
    if (isMonitoring) {
      if (metricsIntervalRef.current) {
        clearInterval(metricsIntervalRef.current);
      }
      setIsMonitoring(false);
    } else {
      measureMetrics(); // Initial measurement
      metricsIntervalRef.current = setInterval(measureMetrics, 5000); // Every 5 seconds
      setIsMonitoring(true);
    }
  }, [isMonitoring, measureMetrics]);

  // Effect to notify about suggestions
  useEffect(() => {
    if (onOptimizationSuggestion) {
      const suggestions = generateSuggestions();
      if (suggestions.length > 0) {
        onOptimizationSuggestion(suggestions);
      }
    }
  }, [metrics, generateSuggestions, onOptimizationSuggestion]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (metricsIntervalRef.current) {
        clearInterval(metricsIntervalRef.current);
      }
    };
  }, []);

  if (!isVisible) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={toggleMonitoring}
        className="fixed bottom-4 right-4 z-50"
      >
        <Activity className="w-4 h-4 mr-2" />
        {isMonitoring ? 'Stop' : 'Monitor'} Performance
      </Button>
    );
  }

  const performanceStatus = getPerformanceStatus();

  return (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Activity className="w-5 h-5" />
            <span>Performance Monitor</span>
            <Badge variant={performanceStatus.status === 'good' ? 'default' : 'destructive'}>
              {performanceStatus.status.toUpperCase()}
            </Badge>
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleMonitoring}
          >
            {isMonitoring ? 'Stop' : 'Start'} Monitoring
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Overview Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium">Render Time</span>
              {getPerformanceTrend('renderTime') === 'up' ? (
                <TrendingUp className="w-3 h-3 text-red-500" />
              ) : getPerformanceTrend('renderTime') === 'down' ? (
                <TrendingDown className="w-3 h-3 text-green-500" />
              ) : null}
            </div>
            <div className="text-2xl font-bold">
              {metrics.renderTime.toFixed(1)}ms
            </div>
            <Progress 
              value={Math.min((metrics.renderTime / 16.67) * 100, 100)} 
              className="h-2"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Database className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium">Memory</span>
              {getPerformanceTrend('memoryUsage') === 'up' ? (
                <TrendingUp className="w-3 h-3 text-red-500" />
              ) : getPerformanceTrend('memoryUsage') === 'down' ? (
                <TrendingDown className="w-3 h-3 text-green-500" />
              ) : null}
            </div>
            <div className="text-2xl font-bold">
              {metrics.memoryUsage.toFixed(1)}MB
            </div>
            <Progress 
              value={Math.min((metrics.memoryUsage / 200) * 100, 100)} 
              className="h-2"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Wifi className="w-4 h-4 text-purple-500" />
              <span className="text-sm font-medium">Latency</span>
              {getPerformanceTrend('connectionLatency') === 'up' ? (
                <TrendingUp className="w-3 h-3 text-red-500" />
              ) : getPerformanceTrend('connectionLatency') === 'down' ? (
                <TrendingDown className="w-3 h-3 text-green-500" />
              ) : null}
            </div>
            <div className="text-2xl font-bold">
              {metrics.connectionLatency.toFixed(0)}ms
            </div>
            <Progress 
              value={Math.min((metrics.connectionLatency / 500) * 100, 100)} 
              className="h-2"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Zap className="w-4 h-4 text-yellow-500" />
              <span className="text-sm font-medium">FPS</span>
              {getPerformanceTrend('fps') === 'up' ? (
                <TrendingUp className="w-3 h-3 text-green-500" />
              ) : getPerformanceTrend('fps') === 'down' ? (
                <TrendingDown className="w-3 h-3 text-red-500" />
              ) : null}
            </div>
            <div className="text-2xl font-bold">
              {metrics.fps.toFixed(0)}
            </div>
            <Progress 
              value={(metrics.fps / 60) * 100} 
              className="h-2"
            />
          </div>
        </div>

        {/* Detailed Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center space-x-2">
              <BarChart3 className="w-5 h-5" />
              <span>Message Performance</span>
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Message Count:</span>
                <span className="font-mono">{metrics.messageCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Virtualized Items:</span>
                <span className="font-mono">{metrics.virtualizedItems}</span>
              </div>
              <div className="flex justify-between">
                <span>Cache Hit Rate:</span>
                <span className="font-mono">{metrics.cacheHitRate.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between">
                <span>Cache Size:</span>
                <span className="font-mono">{metrics.cacheSize}</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center space-x-2">
              <Activity className="w-5 h-5" />
              <span>System Performance</span>
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>DOM Nodes:</span>
                <span className="font-mono">{metrics.domNodes}</span>
              </div>
              <div className="flex justify-between">
                <span>JS Heap Size:</span>
                <span className="font-mono">
                  {metrics.jsHeapSize ? `${(metrics.jsHeapSize / (1024 * 1024)).toFixed(1)}MB` : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Connection Status:</span>
                <Badge variant={connectionStatus === 'connected' ? 'default' : 'destructive'}>
                  {connectionStatus}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Optimization Suggestions */}
        {generateSuggestions().length > 0 && (
          <div className="space-y-2">
            <h3 className="text-lg font-semibold flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              <span>Optimization Suggestions</span>
            </h3>
            <div className="space-y-1">
              {generateSuggestions().map((suggestion, index) => (
                <div key={index} className="flex items-start space-x-2 text-sm">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2 flex-shrink-0" />
                  <span>{suggestion}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Hook for measuring render performance
export const useRenderPerformance = () => {
  const renderStartRef = useRef<number>(0);

  const startMeasurement = useCallback(() => {
    renderStartRef.current = performance.now();
  }, []);

  const endMeasurement = useCallback((): number => {
    if (renderStartRef.current === 0) return 0;
    const duration = performance.now() - renderStartRef.current;
    renderStartRef.current = 0;
    return duration;
  }, []);

  return { startMeasurement, endMeasurement };
};