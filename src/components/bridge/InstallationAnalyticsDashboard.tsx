'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Activity, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Download, 
  TrendingUp, 
  Users, 
  Zap,
  BarChart3,
  PieChart,
  LineChart,
  RefreshCw
} from 'lucide-react';
import { api } from '@/trpc';

interface InstallationAnalyticsDashboardProps {
  gymId?: string;
  timeRange?: '1h' | '24h' | '7d' | '30d';
}

export function InstallationAnalyticsDashboard({ 
  gymId, 
  timeRange = '24h' 
}: InstallationAnalyticsDashboardProps) {
  const [selectedTimeRange, setSelectedTimeRange] = useState(timeRange);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch installation analytics
  const { 
    data: analytics, 
    isLoading: analyticsLoading, 
    refetch: refetchAnalytics 
  } = api.bridgeManagement.getInstallationAnalytics.useQuery({
    gymId,
    timeRange: selectedTimeRange,
    includeSystemInfo: true
  });

  // Fetch performance metrics
  const { 
    data: performanceMetrics, 
    isLoading: performanceLoading,
    refetch: refetchPerformance
  } = api.bridgeManagement.getInstallationPerformanceMetrics.useQuery({
    gymId,
    timeRange: selectedTimeRange
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchAnalytics(), refetchPerformance()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleTimeRangeChange = (newTimeRange: '1h' | '24h' | '7d' | '30d') => {
    setSelectedTimeRange(newTimeRange);
  };

  if (analyticsLoading || performanceLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Installation Analytics</h2>
          <div className="flex items-center space-x-2">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span className="text-sm text-muted-foreground">Loading analytics...</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-muted rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-muted rounded w-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const summary = analytics?.summary || {
    totalInstallations: 0,
    successfulInstallations: 0,
    failedInstallations: 0,
    successRate: 0,
    averageDuration: 0,
    totalErrors: 0,
    totalWarnings: 0
  };
  const errorAnalytics = analytics?.errorAnalytics || {
    commonErrors: [],
    errorsByStep: {},
    errorsByCategory: {}
  };
  const performanceAnalytics = analytics?.performanceAnalytics || {
    averageStepDurations: {},
    downloadMetrics: {
      averageSpeed: 0,
      totalBytesDownloaded: 0,
      averageDuration: 0,
      successRate: 0
    }
  };
  const systemAnalytics = analytics?.systemAnalytics || {
    operatingSystems: {},
    powershellVersions: {},
    architectures: {}
  };
  const timeSeriesData = analytics?.timeSeriesData || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Installation Analytics</h2>
          <p className="text-muted-foreground">
            Monitor bridge installation performance and success rates
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            {['1h', '24h', '7d', '30d'].map((range) => (
              <Button
                key={range}
                variant={selectedTimeRange === range ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleTimeRangeChange(range as any)}
              >
                {range}
              </Button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Installations</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalInstallations || 0}</div>
            <p className="text-xs text-muted-foreground">
              {summary.successfulInstallations || 0} successful, {summary.failedInstallations || 0} failed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.successRate ? `${Math.round(summary.successRate)}%` : '0%'}
            </div>
            <Progress 
              value={summary.successRate || 0} 
              className="mt-2"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.averageDuration ? `${Math.round(summary.averageDuration / 60)}m` : '0m'}
            </div>
            <p className="text-xs text-muted-foreground">
              Average installation time
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Errors</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalErrors || 0}</div>
            <p className="text-xs text-muted-foreground">
              Across all installations
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="errors">Errors</TabsTrigger>
          <TabsTrigger value="system">System Info</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Installation Trends */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <LineChart className="h-5 w-5 mr-2" />
                  Installation Trends
                </CardTitle>
                <CardDescription>
                  Daily installation success and failure rates
                </CardDescription>
              </CardHeader>
              <CardContent>
                {timeSeriesData.length > 0 ? (
                  <div className="space-y-2">
                    {timeSeriesData.slice(-7).map((day: any, index: number) => (
                      <div key={index} className="flex items-center justify-between">
                        <span className="text-sm">{new Date(day.date).toLocaleDateString()}</span>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline" className="text-green-600">
                            {day.successes} ✓
                          </Badge>
                          <Badge variant="outline" className="text-red-600">
                            {day.failures} ✗
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No data available</p>
                )}
              </CardContent>
            </Card>

            {/* Step Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2" />
                  Step Performance
                </CardTitle>
                <CardDescription>
                  Average duration by installation step
                </CardDescription>
              </CardHeader>
              <CardContent>
                {Object.keys(performanceAnalytics.averageStepDurations || {}).length > 0 ? (
                  <div className="space-y-3">
                    {Object.entries(performanceAnalytics.averageStepDurations || {}).map(([step, duration]: [string, any]) => (
                      <div key={step} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="truncate">{step}</span>
                          <span className="font-mono">{Math.round(duration)}ms</span>
                        </div>
                        <Progress 
                          value={Math.min((duration / 10000) * 100, 100)} 
                          className="h-2"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No performance data available</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Download Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Download className="h-5 w-5 mr-2" />
                  Download Metrics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Average Speed</span>
                  <span className="font-mono text-sm">
                    {performanceAnalytics.downloadMetrics?.averageSpeed 
                      ? `${Math.round(performanceAnalytics.downloadMetrics.averageSpeed / 1024)} KB/s`
                      : '0 KB/s'
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Total Downloaded</span>
                  <span className="font-mono text-sm">
                    {performanceAnalytics.downloadMetrics?.totalBytesDownloaded
                      ? `${Math.round(performanceAnalytics.downloadMetrics.totalBytesDownloaded / 1024 / 1024)} MB`
                      : '0 MB'
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Success Rate</span>
                  <span className="font-mono text-sm">
                    {(performanceAnalytics.downloadMetrics as any)?.successRate
                      ? `${Math.round((performanceAnalytics.downloadMetrics as any).successRate)}%`
                      : '0%'
                    }
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Overall Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Zap className="h-5 w-5 mr-2" />
                  Overall Performance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Avg Install Time</span>
                  <span className="font-mono text-sm">
                    {performanceMetrics?.overallPerformance?.averageInstallationTime
                      ? `${Math.round(performanceMetrics.overallPerformance.averageInstallationTime / 60)}m`
                      : '0m'
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Fastest Install</span>
                  <span className="font-mono text-sm">
                    {performanceMetrics?.overallPerformance?.fastestInstallation !== Number.MAX_VALUE
                      ? `${Math.round((performanceMetrics?.overallPerformance?.fastestInstallation || 0) / 60)}m`
                      : '0m'
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Slowest Install</span>
                  <span className="font-mono text-sm">
                    {performanceMetrics?.overallPerformance?.slowestInstallation
                      ? `${Math.round(performanceMetrics.overallPerformance.slowestInstallation / 60)}m`
                      : '0m'
                    }
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Performance Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <PieChart className="h-5 w-5 mr-2" />
                  Speed Distribution
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Fast (&lt;5m)</span>
                  <Badge variant="outline" className="text-green-600">
                    {performanceMetrics?.overallPerformance?.performanceDistribution?.fast || 0}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Normal (5-15m)</span>
                  <Badge variant="outline" className="text-yellow-600">
                    {performanceMetrics?.overallPerformance?.performanceDistribution?.normal || 0}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Slow (&gt;15m)</span>
                  <Badge variant="outline" className="text-red-600">
                    {performanceMetrics?.overallPerformance?.performanceDistribution?.slow || 0}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="errors" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Common Errors */}
            <Card>
              <CardHeader>
                <CardTitle>Common Errors</CardTitle>
                <CardDescription>Most frequent error categories</CardDescription>
              </CardHeader>
              <CardContent>
                {errorAnalytics.commonErrors?.length > 0 ? (
                  <div className="space-y-2">
                    {errorAnalytics.commonErrors.map((error: any, index: number) => (
                      <div key={index} className="flex items-center justify-between">
                        <span className="text-sm truncate">{error.category}</span>
                        <Badge variant="outline">{error.count}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No error data available</p>
                )}
              </CardContent>
            </Card>

            {/* Errors by Step */}
            <Card>
              <CardHeader>
                <CardTitle>Errors by Step</CardTitle>
                <CardDescription>Installation step failure rates</CardDescription>
              </CardHeader>
              <CardContent>
                {Object.keys(errorAnalytics.errorsByStep || {}).length > 0 ? (
                  <div className="space-y-2">
                    {Object.entries(errorAnalytics.errorsByStep || {}).map(([step, count]: [string, any]) => (
                      <div key={step} className="flex items-center justify-between">
                        <span className="text-sm truncate">{step}</span>
                        <Badge variant="outline">{count}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No step error data available</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="system" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Operating Systems */}
            <Card>
              <CardHeader>
                <CardTitle>Operating Systems</CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(systemAnalytics.operatingSystems || {}).length > 0 ? (
                  <div className="space-y-2">
                    {Object.entries(systemAnalytics.operatingSystems || {}).map(([os, count]: [string, any]) => (
                      <div key={os} className="flex items-center justify-between">
                        <span className="text-sm">{os}</span>
                        <Badge variant="outline">{count}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No OS data available</p>
                )}
              </CardContent>
            </Card>

            {/* PowerShell Versions */}
            <Card>
              <CardHeader>
                <CardTitle>PowerShell Versions</CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(systemAnalytics.powershellVersions || {}).length > 0 ? (
                  <div className="space-y-2">
                    {Object.entries(systemAnalytics.powershellVersions || {}).map(([version, count]: [string, any]) => (
                      <div key={version} className="flex items-center justify-between">
                        <span className="text-sm">PowerShell {version}</span>
                        <Badge variant="outline">{count}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No PowerShell version data available</p>
                )}
              </CardContent>
            </Card>

            {/* Architectures */}
            <Card>
              <CardHeader>
                <CardTitle>System Architecture</CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(systemAnalytics.architectures || {}).length > 0 ? (
                  <div className="space-y-2">
                    {Object.entries(systemAnalytics.architectures || {}).map(([arch, count]: [string, any]) => (
                      <div key={arch} className="flex items-center justify-between">
                        <span className="text-sm">{arch}</span>
                        <Badge variant="outline">{count}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No architecture data available</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Alerts */}
      {summary.successRate < 80 && summary.totalInstallations > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Installation success rate is below 80%. Consider reviewing common errors and system requirements.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}