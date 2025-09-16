/**
 * Non-intrusive Development Notification System
 * 
 * Provides a clean, dismissible notification system for development warnings
 * that reduces console noise while keeping developers informed.
 */

export type NotificationType =
    | 'warning'
    | 'info'
    | 'error'
    | 'success'
    | 'positioning'
    | 'performance'
    | 'api'
    | 'development-key';

export type NotificationPriority = 'low' | 'medium' | 'high';

export interface DevNotification {
    id: string;
    type: NotificationType;
    priority: NotificationPriority;
    title: string;
    message: string;
    details?: string;
    action?: NotificationAction;
    timestamp: Date;
    dismissible: boolean;
    autoHide: boolean;
    hideAfter?: number; // milliseconds
    groupKey?: string;
    count?: number;
}

export interface NotificationAction {
    label: string;
    handler: () => void;
    style?: 'primary' | 'secondary' | 'danger';
}

export interface NotificationGroup {
    key: string;
    notifications: DevNotification[];
    collapsed: boolean;
    title: string;
}

export interface DevNotificationConfig {
    maxNotifications: number;
    groupSimilar: boolean;
    enableAutoHide: boolean;
    defaultHideDelay: number;
    position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
    enableSounds: boolean;
    persistDismissed: boolean;
}

const DEFAULT_CONFIG: DevNotificationConfig = {
    maxNotifications: 10,
    groupSimilar: true,
    enableAutoHide: true,
    defaultHideDelay: 5000,
    position: 'top-right',
    enableSounds: false,
    persistDismissed: true,
};

/**
 * Development notification manager
 */
export class DevNotificationManager {
    private notifications: Map<string, DevNotification> = new Map();
    private groups: Map<string, NotificationGroup> = new Map();
    private dismissedNotifications: Set<string> = new Set();
    private config: DevNotificationConfig;
    private container?: HTMLElement;
    private listeners: Set<(notifications: DevNotification[]) => void> = new Set();

    constructor(config: Partial<DevNotificationConfig> = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };

        if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
            this.initializeContainer();
            this.loadDismissedNotifications();
        }
    }

    /**
     * Shows a development notification
     */
    show(notification: Omit<DevNotification, 'id' | 'timestamp'>): string {
        if (process.env.NODE_ENV !== 'development') {
            return '';
        }

        const id = this.generateId();
        const fullNotification: DevNotification = {
            ...notification,
            id,
            timestamp: new Date(),
            hideAfter: notification.hideAfter || this.config.defaultHideDelay,
        };

        // Check if this notification was previously dismissed
        const dismissKey = this.getDismissKey(fullNotification);
        if (this.dismissedNotifications.has(dismissKey)) {
            return id;
        }

        // Handle grouping
        if (this.config.groupSimilar && notification.groupKey) {
            this.addToGroup(fullNotification);
        } else {
            this.notifications.set(id, fullNotification);
        }

        // Auto-hide if enabled
        if (fullNotification.autoHide && this.config.enableAutoHide) {
            setTimeout(() => {
                this.hide(id);
            }, fullNotification.hideAfter);
        }

        // Limit total notifications
        this.enforceMaxNotifications();

        // Notify listeners
        this.notifyListeners();

        // Render if container exists
        if (this.container) {
            this.render();
        }

        return id;
    }

    /**
     * Hides a notification
     */
    hide(id: string): void {
        if (this.notifications.has(id)) {
            this.notifications.delete(id);
            this.notifyListeners();

            if (this.container) {
                this.render();
            }
        }
    }

    /**
     * Dismisses a notification (prevents it from showing again)
     */
    dismiss(id: string): void {
        const notification = this.notifications.get(id);
        if (notification) {
            const dismissKey = this.getDismissKey(notification);
            this.dismissedNotifications.add(dismissKey);

            if (this.config.persistDismissed) {
                this.saveDismissedNotifications();
            }

            this.hide(id);
        }
    }

    /**
     * Clears all notifications
     */
    clear(): void {
        this.notifications.clear();
        this.groups.clear();
        this.notifyListeners();

        if (this.container) {
            this.render();
        }
    }

    /**
     * Gets all current notifications
     */
    getNotifications(): DevNotification[] {
        return Array.from(this.notifications.values())
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    }

    /**
     * Gets all notification groups
     */
    getGroups(): NotificationGroup[] {
        return Array.from(this.groups.values());
    }

    /**
     * Subscribes to notification changes
     */
    subscribe(listener: (notifications: DevNotification[]) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /**
     * Updates configuration
     */
    updateConfig(newConfig: Partial<DevNotificationConfig>): void {
        this.config = { ...this.config, ...newConfig };

        if (this.container) {
            this.updateContainerPosition();
        }
    }

    /**
     * Shows a warning notification
     */
    warning(title: string, message: string, options: Partial<DevNotification> = {}): string {
        return this.show({
            type: 'warning',
            priority: 'medium',
            title,
            message,
            dismissible: true,
            autoHide: true,
            ...options,
        });
    }

    /**
     * Shows an info notification
     */
    info(title: string, message: string, options: Partial<DevNotification> = {}): string {
        return this.show({
            type: 'info',
            priority: 'low',
            title,
            message,
            dismissible: true,
            autoHide: true,
            ...options,
        });
    }

    /**
     * Shows an error notification
     */
    error(title: string, message: string, options: Partial<DevNotification> = {}): string {
        return this.show({
            type: 'error',
            priority: 'high',
            title,
            message,
            dismissible: true,
            autoHide: false,
            ...options,
        });
    }

    /**
     * Shows a positioning issue notification
     */
    positioningIssue(
        element: Element,
        issue: string,
        suggestion: string,
        autoFixable: boolean = false
    ): string {
        const action = autoFixable ? {
            label: 'Auto-fix',
            handler: () => {
                // This would integrate with positioning utils
                console.log('Auto-fixing positioning issue for:', element);
            },
            style: 'primary' as const,
        } : undefined;

        return this.show({
            type: 'positioning',
            priority: 'medium',
            title: 'Positioning Issue Detected',
            message: issue,
            details: suggestion,
            action,
            dismissible: true,
            autoHide: !autoFixable,
            groupKey: 'positioning-issues',
        });
    }

    /**
     * Shows a development key warning
     */
    developmentKeyWarning(service: string, keyType: string): string {
        return this.show({
            type: 'development-key',
            priority: 'low',
            title: 'Development Key Detected',
            message: `${service} is using a ${keyType} key`,
            details: 'Remember to replace with production keys before deployment',
            dismissible: true,
            autoHide: true,
            groupKey: 'development-keys',
        });
    }

    /**
     * Adds notification to a group
     */
    private addToGroup(notification: DevNotification): void {
        const groupKey = notification.groupKey!;

        if (!this.groups.has(groupKey)) {
            this.groups.set(groupKey, {
                key: groupKey,
                notifications: [],
                collapsed: false,
                title: this.getGroupTitle(groupKey),
            });
        }

        const group = this.groups.get(groupKey)!;

        // Check if similar notification exists in group
        const existing = group.notifications.find(n =>
            n.title === notification.title && n.message === notification.message
        );

        if (existing) {
            existing.count = (existing.count || 1) + 1;
            existing.timestamp = notification.timestamp;
        } else {
            group.notifications.push({ ...notification, count: 1 });
        }

        // Limit group size
        if (group.notifications.length > 5) {
            group.notifications = group.notifications.slice(-5);
        }
    }

    /**
     * Gets title for notification group
     */
    private getGroupTitle(groupKey: string): string {
        const titles: Record<string, string> = {
            'positioning-issues': 'Positioning Issues',
            'development-keys': 'Development Keys',
            'performance-warnings': 'Performance Warnings',
            'api-issues': 'API Issues',
        };

        return titles[groupKey] || groupKey;
    }

    /**
     * Generates unique notification ID
     */
    private generateId(): string {
        return `dev-notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Gets dismiss key for notification persistence
     */
    private getDismissKey(notification: DevNotification): string {
        return `${notification.type}:${notification.title}:${notification.message}`;
    }

    /**
     * Enforces maximum notification limit
     */
    private enforceMaxNotifications(): void {
        const notifications = this.getNotifications();
        if (notifications.length > this.config.maxNotifications) {
            const toRemove = notifications.slice(this.config.maxNotifications);
            toRemove.forEach(notification => {
                this.notifications.delete(notification.id);
            });
        }
    }

    /**
     * Notifies all listeners of changes
     */
    private notifyListeners(): void {
        const notifications = this.getNotifications();
        this.listeners.forEach(listener => listener(notifications));
    }

    /**
     * Initializes the notification container
     */
    private initializeContainer(): void {
        this.container = document.createElement('div');
        this.container.id = 'dev-notifications-container';
        this.updateContainerPosition();

        // Add styles
        this.addStyles();

        document.body.appendChild(this.container);
    }

    /**
     * Updates container position based on config
     */
    private updateContainerPosition(): void {
        if (!this.container) return;

        const positions = {
            'top-right': { top: '20px', right: '20px', left: 'auto', bottom: 'auto' },
            'top-left': { top: '20px', left: '20px', right: 'auto', bottom: 'auto' },
            'bottom-right': { bottom: '20px', right: '20px', left: 'auto', top: 'auto' },
            'bottom-left': { bottom: '20px', left: '20px', right: 'auto', top: 'auto' },
        };

        const position = positions[this.config.position];
        Object.assign(this.container.style, {
            position: 'fixed',
            zIndex: '10000',
            pointerEvents: 'none',
            ...position,
        });
    }

    /**
     * Adds CSS styles for notifications
     */
    private addStyles(): void {
        if (document.getElementById('dev-notifications-styles')) return;

        const styles = document.createElement('style');
        styles.id = 'dev-notifications-styles';
        styles.textContent = `
      .dev-notification {
        background: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        margin-bottom: 8px;
        padding: 12px 16px;
        max-width: 400px;
        pointer-events: auto;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        line-height: 1.4;
        border-left: 4px solid #e2e8f0;
        animation: slideIn 0.3s ease-out;
      }
      
      .dev-notification.warning { border-left-color: #f59e0b; }
      .dev-notification.error { border-left-color: #ef4444; }
      .dev-notification.info { border-left-color: #3b82f6; }
      .dev-notification.success { border-left-color: #10b981; }
      .dev-notification.positioning { border-left-color: #8b5cf6; }
      .dev-notification.development-key { border-left-color: #f59e0b; }
      
      .dev-notification-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 4px;
      }
      
      .dev-notification-title {
        font-weight: 600;
        color: #1f2937;
        margin: 0;
      }
      
      .dev-notification-close {
        background: none;
        border: none;
        font-size: 18px;
        cursor: pointer;
        color: #6b7280;
        padding: 0;
        margin-left: 8px;
      }
      
      .dev-notification-message {
        color: #4b5563;
        margin: 4px 0;
      }
      
      .dev-notification-details {
        color: #6b7280;
        font-size: 12px;
        margin: 4px 0;
      }
      
      .dev-notification-action {
        margin-top: 8px;
      }
      
      .dev-notification-button {
        background: #3b82f6;
        color: white;
        border: none;
        border-radius: 4px;
        padding: 4px 8px;
        font-size: 12px;
        cursor: pointer;
      }
      
      .dev-notification-count {
        background: #ef4444;
        color: white;
        border-radius: 10px;
        padding: 2px 6px;
        font-size: 10px;
        font-weight: bold;
        margin-left: 8px;
      }
      
      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
    `;

        document.head.appendChild(styles);
    }

    /**
     * Renders notifications in the container
     */
    private render(): void {
        if (!this.container) return;

        const notifications = this.getNotifications();
        const groups = this.getGroups();

        this.container.innerHTML = '';

        // Render individual notifications
        notifications.forEach(notification => {
            if (!notification.groupKey) {
                const element = this.createNotificationElement(notification);
                this.container!.appendChild(element);
            }
        });

        // Render groups
        groups.forEach(group => {
            const groupElement = this.createGroupElement(group);
            this.container!.appendChild(groupElement);
        });
    }

    /**
     * Creates a notification DOM element
     */
    private createNotificationElement(notification: DevNotification): HTMLElement {
        const element = document.createElement('div');
        element.className = `dev-notification ${notification.type}`;

        const countBadge = notification.count && notification.count > 1
            ? `<span class="dev-notification-count">${notification.count}</span>`
            : '';

        element.innerHTML = `
      <div class="dev-notification-header">
        <h4 class="dev-notification-title">${notification.title}${countBadge}</h4>
        ${notification.dismissible ? '<button class="dev-notification-close">&times;</button>' : ''}
      </div>
      <div class="dev-notification-message">${notification.message}</div>
      ${notification.details ? `<div class="dev-notification-details">${notification.details}</div>` : ''}
      ${notification.action ? `
        <div class="dev-notification-action">
          <button class="dev-notification-button">${notification.action.label}</button>
        </div>
      ` : ''}
    `;

        // Add event listeners
        if (notification.dismissible) {
            const closeButton = element.querySelector('.dev-notification-close');
            closeButton?.addEventListener('click', () => this.dismiss(notification.id));
        }

        if (notification.action) {
            const actionButton = element.querySelector('.dev-notification-button');
            actionButton?.addEventListener('click', () => {
                notification.action!.handler();
                this.hide(notification.id);
            });
        }

        return element;
    }

    /**
     * Creates a group DOM element
     */
    private createGroupElement(group: NotificationGroup): HTMLElement {
        const element = document.createElement('div');
        element.className = 'dev-notification-group';

        // For now, just render the latest notification from the group
        const latest = group.notifications[group.notifications.length - 1];
        if (latest) {
            return this.createNotificationElement(latest);
        }

        return element;
    }

    /**
     * Loads dismissed notifications from storage
     */
    private loadDismissedNotifications(): void {
        if (!this.config.persistDismissed) return;

        try {
            const stored = localStorage.getItem('dev-notifications-dismissed');
            if (stored) {
                const dismissed = JSON.parse(stored);
                this.dismissedNotifications = new Set(dismissed);
            }
        } catch (error) {
            console.warn('Failed to load dismissed notifications:', error);
        }
    }

    /**
     * Saves dismissed notifications to storage
     */
    private saveDismissedNotifications(): void {
        if (!this.config.persistDismissed) return;

        try {
            const dismissed = Array.from(this.dismissedNotifications);
            localStorage.setItem('dev-notifications-dismissed', JSON.stringify(dismissed));
        } catch (error) {
            console.warn('Failed to save dismissed notifications:', error);
        }
    }
}

/**
 * Global development notification manager instance
 */
export const devNotifications = new DevNotificationManager();

/**
 * Utility functions for common notification types
 */
export const notify = {
    warning: (title: string, message: string, options?: Partial<DevNotification>) =>
        devNotifications.warning(title, message, options),

    info: (title: string, message: string, options?: Partial<DevNotification>) =>
        devNotifications.info(title, message, options),

    error: (title: string, message: string, options?: Partial<DevNotification>) =>
        devNotifications.error(title, message, options),

    positioning: (element: Element, issue: string, suggestion: string, autoFixable?: boolean) =>
        devNotifications.positioningIssue(element, issue, suggestion, autoFixable),

    developmentKey: (service: string, keyType: string) =>
        devNotifications.developmentKeyWarning(service, keyType),
};