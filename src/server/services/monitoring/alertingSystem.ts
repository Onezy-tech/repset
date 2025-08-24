import { ServiceContext } from "@/server/types/serviceContext";
import { inviteMonitoringService, MonitoringAlert } from "./inviteMonitoring";

export interface AlertChannel {
  type: "EMAIL" | "WEBHOOK" | "CONSOLE" | "DATABASE";
  config: Record<string, any>;
  enabled: boolean;
}

export interface AlertRule {
  id: string;
  name: string;
  description: string;
  alertTypes: string[]; // Which alert types this rule applies to
  severity: ("LOW" | "MEDIUM" | "HIGH" | "CRITICAL")[];
  channels: string[]; // Which channels to send alerts to
  cooldownMinutes: number; // Minimum time between alerts of the same type
  enabled: boolean;
}

/**
 * Alerting system for invite monitoring
 * Handles sending alerts through various channels when issues are detected
 */
export class AlertingSystem {
  private static instance: AlertingSystem;
  private channels: Map<string, AlertChannel> = new Map();
  private rules: Map<string, AlertRule> = new Map();
  private lastAlertTimes: Map<string, Date> = new Map();

  private constructor() {
    this.setupDefaultChannels();
    this.setupDefaultRules();
  }

  public static getInstance(): AlertingSystem {
    if (!AlertingSystem.instance) {
      AlertingSystem.instance = new AlertingSystem();
    }
    return AlertingSystem.instance;
  }

  /**
   * Setup default alert channels
   */
  private setupDefaultChannels(): void {
    // Console logging channel (always enabled for development)
    this.channels.set("console", {
      type: "CONSOLE",
      config: {},
      enabled: true,
    });

    // Email channel (would need SMTP configuration)
    this.channels.set("email-admin", {
      type: "EMAIL",
      config: {
        to: process.env.ADMIN_EMAIL || "admin@example.com",
        subject: "Gym Invite System Alert",
      },
      enabled: !!process.env.ADMIN_EMAIL,
    });

    // Webhook channel (for integration with Slack, Discord, etc.)
    this.channels.set("webhook-slack", {
      type: "WEBHOOK",
      config: {
        url: process.env.SLACK_WEBHOOK_URL || "",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      },
      enabled: !!process.env.SLACK_WEBHOOK_URL,
    });

    // Database logging channel
    this.channels.set("database", {
      type: "DATABASE",
      config: {},
      enabled: true,
    });
  }

  /**
   * Setup default alert rules
   */
  private setupDefaultRules(): void {
    // Critical alerts - send immediately to all channels
    this.rules.set("critical-alerts", {
      id: "critical-alerts",
      name: "Critical System Issues",
      description: "Immediate notification for critical system issues",
      alertTypes: [
        "LOW_ACCEPTANCE_RATE",
        "HIGH_EXPIRATION_RATE",
        "HIGH_FAILURE_RATE",
      ],
      severity: ["CRITICAL"],
      channels: ["console", "email-admin", "webhook-slack", "database"],
      cooldownMinutes: 30, // Don't spam critical alerts
      enabled: true,
    });

    // High priority alerts
    this.rules.set("high-priority", {
      id: "high-priority",
      name: "High Priority Issues",
      description: "Important issues that need attention",
      alertTypes: [
        "LOW_ACCEPTANCE_RATE",
        "HIGH_EXPIRATION_RATE",
        "TOO_MANY_PENDING",
      ],
      severity: ["HIGH"],
      channels: ["console", "email-admin", "database"],
      cooldownMinutes: 60,
      enabled: true,
    });

    // Medium priority alerts
    this.rules.set("medium-priority", {
      id: "medium-priority",
      name: "Medium Priority Issues",
      description: "Issues that should be monitored",
      alertTypes: ["SLOW_ACCEPTANCE", "TOO_MANY_PENDING"],
      severity: ["MEDIUM"],
      channels: ["console", "database"],
      cooldownMinutes: 120,
      enabled: true,
    });

    // Low priority alerts
    this.rules.set("low-priority", {
      id: "low-priority",
      name: "Low Priority Issues",
      description: "Minor issues for tracking",
      alertTypes: ["SLOW_ACCEPTANCE"],
      severity: ["LOW"],
      channels: ["console", "database"],
      cooldownMinutes: 240,
      enabled: true,
    });
  }

  /**
   * Process and send alerts based on current monitoring data
   */
  public async processAlerts(
    ctx: ServiceContext,
    gymId?: string
  ): Promise<{
    alertsGenerated: number;
    alertsSent: number;
    errors: string[];
  }> {
    const result: {
      alertsGenerated: number;
      alertsSent: number;
      errors: string[];
    } = {
      alertsGenerated: 0,
      alertsSent: 0,
      errors: [],
    };

    try {
      // Check for new alerts
      const newAlerts = await inviteMonitoringService.checkAlerts(ctx, gymId);
      result.alertsGenerated = newAlerts.length;

      // Process each alert
      for (const alert of newAlerts) {
        try {
          const sent = await this.sendAlert(alert);
          if (sent) {
            result.alertsSent++;
          }
        } catch (error) {
          const errorMsg = `Failed to send alert ${alert.id}: ${
            error instanceof Error ? error.message : "Unknown error"
          }`;
          result.errors.push(errorMsg);
          console.error("[ALERTING] " + errorMsg);
        }
      }

      return result;
    } catch (error) {
      const errorMsg = `Error processing alerts: ${
        error instanceof Error ? error.message : "Unknown error"
      }`;
      result.errors.push(errorMsg);
      console.error("[ALERTING] " + errorMsg);
      return result;
    }
  }

  /**
   * Send an individual alert through appropriate channels
   */
  private async sendAlert(alert: MonitoringAlert): Promise<boolean> {
    try {
      // Find applicable rules
      const applicableRules = Array.from(this.rules.values()).filter(
        (rule) =>
          rule.enabled &&
          rule.alertTypes.includes(alert.type) &&
          rule.severity.includes(alert.severity)
      );

      if (applicableRules.length === 0) {
        console.log(`[ALERTING] No applicable rules for alert ${alert.id}`);
        return false;
      }

      // Check cooldown
      const cooldownKey = `${alert.type}-${alert.gymId || "global"}`;
      const lastAlertTime = this.lastAlertTimes.get(cooldownKey);
      const minCooldown = Math.min(
        ...applicableRules.map((rule) => rule.cooldownMinutes)
      );

      if (lastAlertTime) {
        const timeSinceLastAlert =
          (Date.now() - lastAlertTime.getTime()) / (1000 * 60);
        if (timeSinceLastAlert < minCooldown) {
          console.log(
            `[ALERTING] Alert ${
              alert.id
            } suppressed due to cooldown (${timeSinceLastAlert.toFixed(
              1
            )}/${minCooldown} minutes)`
          );
          return false;
        }
      }

      // Collect all channels from applicable rules
      const channelIds = new Set<string>();
      applicableRules.forEach((rule) => {
        rule.channels.forEach((channelId) => channelIds.add(channelId));
      });

      // Send alert to each channel
      let sentToAnyChannel = false;
      for (const channelId of channelIds) {
        try {
          const sent = await this.sendToChannel(channelId, alert);
          if (sent) {
            sentToAnyChannel = true;
          }
        } catch (error) {
          console.error(
            `[ALERTING] Failed to send alert ${alert.id} to channel ${channelId}:`,
            error
          );
        }
      }

      // Update last alert time if sent successfully
      if (sentToAnyChannel) {
        this.lastAlertTimes.set(cooldownKey, new Date());
      }

      return sentToAnyChannel;
    } catch (error) {
      console.error(`[ALERTING] Error sending alert ${alert.id}:`, error);
      return false;
    }
  }

  /**
   * Send alert to a specific channel
   */
  private async sendToChannel(
    channelId: string,
    alert: MonitoringAlert
  ): Promise<boolean> {
    const channel = this.channels.get(channelId);
    if (!channel || !channel.enabled) {
      return false;
    }

    try {
      switch (channel.type) {
        case "CONSOLE":
          return this.sendToConsole(alert);

        case "EMAIL":
          return await this.sendToEmail(channel, alert);

        case "WEBHOOK":
          return await this.sendToWebhook(channel, alert);

        case "DATABASE":
          return await this.sendToDatabase(alert);

        default:
          console.warn(`[ALERTING] Unknown channel type: ${channel.type}`);
          return false;
      }
    } catch (error) {
      console.error(`[ALERTING] Error sending to channel ${channelId}:`, error);
      return false;
    }
  }

  /**
   * Send alert to console
   */
  private sendToConsole(alert: MonitoringAlert): boolean {
    const emoji = {
      LOW: "🟡",
      MEDIUM: "🟠",
      HIGH: "🔴",
      CRITICAL: "🚨",
    }[alert.severity];

    console.log(`\n${emoji} [ALERT] ${alert.severity} - ${alert.type}`);
    console.log(`Message: ${alert.message}`);
    console.log(`Gym ID: ${alert.gymId || "Global"}`);
    console.log(`Time: ${alert.timestamp.toISOString()}`);
    console.log(`Details:`, alert.details);
    console.log("");

    return true;
  }

  /**
   * Send alert to email (placeholder implementation)
   */
  private async sendToEmail(
    channel: AlertChannel,
    alert: MonitoringAlert
  ): Promise<boolean> {
    // This would integrate with your email service
    console.log(`[ALERTING] Would send email alert to ${channel.config.to}:`, {
      subject: `${channel.config.subject} - ${alert.severity}`,
      message: alert.message,
      details: alert.details,
    });

    // Return true if email would be sent successfully
    return true;
  }

  /**
   * Send alert to webhook (e.g., Slack)
   */
  private async sendToWebhook(
    channel: AlertChannel,
    alert: MonitoringAlert
  ): Promise<boolean> {
    if (!channel.config.url) {
      return false;
    }

    try {
      const payload = {
        text: `🚨 Gym Invite System Alert`,
        attachments: [
          {
            color: {
              LOW: "warning",
              MEDIUM: "warning",
              HIGH: "danger",
              CRITICAL: "danger",
            }[alert.severity],
            fields: [
              {
                title: "Alert Type",
                value: alert.type,
                short: true,
              },
              {
                title: "Severity",
                value: alert.severity,
                short: true,
              },
              {
                title: "Message",
                value: alert.message,
                short: false,
              },
              {
                title: "Gym ID",
                value: alert.gymId || "Global",
                short: true,
              },
              {
                title: "Time",
                value: alert.timestamp.toISOString(),
                short: true,
              },
            ],
          },
        ],
      };

      // This would make an actual HTTP request
      console.log(
        `[ALERTING] Would send webhook to ${channel.config.url}:`,
        payload
      );

      return true;
    } catch (error) {
      console.error("[ALERTING] Webhook send error:", error);
      return false;
    }
  }

  /**
   * Send alert to database (for persistent logging)
   */
  private async sendToDatabase(alert: MonitoringAlert): Promise<boolean> {
    try {
      // This would store the alert in the database
      console.log(`[ALERTING] Would store alert in database:`, {
        id: alert.id,
        type: alert.type,
        severity: alert.severity,
        message: alert.message,
        gymId: alert.gymId,
        timestamp: alert.timestamp,
        details: alert.details,
      });

      return true;
    } catch (error) {
      console.error("[ALERTING] Database storage error:", error);
      return false;
    }
  }

  /**
   * Add or update an alert channel
   */
  public setChannel(id: string, channel: AlertChannel): void {
    this.channels.set(id, channel);
    console.log(`[ALERTING] Channel ${id} updated:`, channel);
  }

  /**
   * Add or update an alert rule
   */
  public setRule(rule: AlertRule): void {
    this.rules.set(rule.id, rule);
    console.log(`[ALERTING] Rule ${rule.id} updated:`, rule);
  }

  /**
   * Get all active channels
   */
  public getChannels(): Map<string, AlertChannel> {
    return new Map(this.channels);
  }

  /**
   * Get all active rules
   */
  public getRules(): Map<string, AlertRule> {
    return new Map(this.rules);
  }

  /**
   * Test alert system by sending a test alert
   */
  public async sendTestAlert(channelId?: string): Promise<boolean> {
    const testAlert: MonitoringAlert = {
      id: `test-alert-${Date.now()}`,
      type: "LOW_ACCEPTANCE_RATE",
      severity: "MEDIUM",
      message: "This is a test alert to verify the alerting system is working",
      details: {
        test: true,
        timestamp: new Date().toISOString(),
      },
      timestamp: new Date(),
      resolved: false,
    };

    if (channelId) {
      return await this.sendToChannel(channelId, testAlert);
    } else {
      return await this.sendAlert(testAlert);
    }
  }
}

// Export singleton instance
export const alertingSystem = AlertingSystem.getInstance();
