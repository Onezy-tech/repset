import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    DevNotificationManager,
    notify,
    type DevNotificationConfig
} from '../dev-notifications';

// Mock DOM environment
Object.defineProperty(window, 'localStorage', {
    value: {
        getItem: vi.fn(),
        setItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn(),
    },
    writable: true,
});

describe('DevNotificationManager', () => {
    let manager: DevNotificationManager;
    const originalEnv = process.env.NODE_ENV;

    beforeEach(() => {
        process.env.NODE_ENV = 'development';
        manager = new DevNotificationManager();
        vi.clearAllMocks();
    });

    afterEach(() => {
        process.env.NODE_ENV = originalEnv;
    });

    describe('show', () => {
        it('should create and store a notification', () => {
            const id = manager.show({
                type: 'warning',
                priority: 'medium',
                title: 'Test Warning',
                message: 'This is a test warning',
                dismissible: true,
                autoHide: false,
            });

            expect(id).toBeTruthy();

            const notifications = manager.getNotifications();
            expect(notifications).toHaveLength(1);
            expect(notifications[0].title).toBe('Test Warning');
            expect(notifications[0].type).toBe('warning');
        });

        it('should not create notifications in production mode', () => {
            process.env.NODE_ENV = 'production';

            const id = manager.show({
                type: 'warning',
                priority: 'medium',
                title: 'Test Warning',
                message: 'This is a test warning',
                dismissible: true,
                autoHide: false,
            });

            expect(id).toBe('');
            expect(manager.getNotifications()).toHaveLength(0);
        });

        it('should group similar notifications when grouping is enabled', () => {
            const config: Partial<DevNotificationConfig> = {
                groupSimilar: true,
            };
            manager = new DevNotificationManager(config);

            manager.show({
                type: 'warning',
                priority: 'medium',
                title: 'Test Warning',
                message: 'This is a test warning',
                dismissible: true,
                autoHide: false,
                groupKey: 'test-group',
            });

            manager.show({
                type: 'warning',
                priority: 'medium',
                title: 'Test Warning',
                message: 'This is a test warning',
                dismissible: true,
                autoHide: false,
                groupKey: 'test-group',
            });

            const groups = manager.getGroups();
            expect(groups).toHaveLength(1);
            expect(groups[0].notifications).toHaveLength(1);
            expect(groups[0].notifications[0].count).toBe(2);
        });

        it('should enforce maximum notification limit', () => {
            const config: Partial<DevNotificationConfig> = {
                maxNotifications: 2,
            };
            manager = new DevNotificationManager(config);

            // Add 3 notifications
            manager.show({
                type: 'info',
                priority: 'low',
                title: 'First',
                message: 'First notification',
                dismissible: true,
                autoHide: false,
            });

            manager.show({
                type: 'info',
                priority: 'low',
                title: 'Second',
                message: 'Second notification',
                dismissible: true,
                autoHide: false,
            });

            manager.show({
                type: 'info',
                priority: 'low',
                title: 'Third',
                message: 'Third notification',
                dismissible: true,
                autoHide: false,
            });

            const notifications = manager.getNotifications();
            expect(notifications).toHaveLength(2);
            expect(notifications[0].title).toBe('Third'); // Most recent first
            expect(notifications[1].title).toBe('Second');
        });
    });

    describe('hide', () => {
        it('should remove a notification', () => {
            const id = manager.show({
                type: 'info',
                priority: 'low',
                title: 'Test',
                message: 'Test message',
                dismissible: true,
                autoHide: false,
            });

            expect(manager.getNotifications()).toHaveLength(1);

            manager.hide(id);

            expect(manager.getNotifications()).toHaveLength(0);
        });
    });

    describe('dismiss', () => {
        it('should dismiss a notification and prevent it from showing again', () => {
            const id = manager.show({
                type: 'info',
                priority: 'low',
                title: 'Test',
                message: 'Test message',
                dismissible: true,
                autoHide: false,
            });

            manager.dismiss(id);

            expect(manager.getNotifications()).toHaveLength(0);

            // Try to show the same notification again
            const newId = manager.show({
                type: 'info',
                priority: 'low',
                title: 'Test',
                message: 'Test message',
                dismissible: true,
                autoHide: false,
            });

            expect(newId).toBeTruthy();
            expect(manager.getNotifications()).toHaveLength(0); // Should be dismissed
        });
    });

    describe('clear', () => {
        it('should remove all notifications', () => {
            manager.show({
                type: 'info',
                priority: 'low',
                title: 'First',
                message: 'First message',
                dismissible: true,
                autoHide: false,
            });

            manager.show({
                type: 'warning',
                priority: 'medium',
                title: 'Second',
                message: 'Second message',
                dismissible: true,
                autoHide: false,
            });

            expect(manager.getNotifications()).toHaveLength(2);

            manager.clear();

            expect(manager.getNotifications()).toHaveLength(0);
        });
    });

    describe('subscribe', () => {
        it('should notify listeners when notifications change', () => {
            const listener = vi.fn();
            const unsubscribe = manager.subscribe(listener);

            manager.show({
                type: 'info',
                priority: 'low',
                title: 'Test',
                message: 'Test message',
                dismissible: true,
                autoHide: false,
            });

            expect(listener).toHaveBeenCalled();

            unsubscribe();

            manager.show({
                type: 'warning',
                priority: 'medium',
                title: 'Another Test',
                message: 'Another test message',
                dismissible: true,
                autoHide: false,
            });

            // Should not be called again after unsubscribe
            expect(listener).toHaveBeenCalledTimes(1);
        });
    });

    describe('convenience methods', () => {
        it('should create warning notifications', () => {
            const id = manager.warning('Warning Title', 'Warning message');

            const notifications = manager.getNotifications();
            expect(notifications).toHaveLength(1);
            expect(notifications[0].type).toBe('warning');
            expect(notifications[0].title).toBe('Warning Title');
        });

        it('should create info notifications', () => {
            const id = manager.info('Info Title', 'Info message');

            const notifications = manager.getNotifications();
            expect(notifications).toHaveLength(1);
            expect(notifications[0].type).toBe('info');
            expect(notifications[0].title).toBe('Info Title');
        });

        it('should create error notifications', () => {
            const id = manager.error('Error Title', 'Error message');

            const notifications = manager.getNotifications();
            expect(notifications).toHaveLength(1);
            expect(notifications[0].type).toBe('error');
            expect(notifications[0].title).toBe('Error Title');
            expect(notifications[0].autoHide).toBe(false); // Errors should not auto-hide
        });

        it('should create positioning issue notifications', () => {
            const element = document.createElement('div');
            const id = manager.positioningIssue(
                element,
                'Container positioning issue',
                'Add position: relative',
                true
            );

            const notifications = manager.getNotifications();
            expect(notifications).toHaveLength(1);
            expect(notifications[0].type).toBe('positioning');
            expect(notifications[0].title).toBe('Positioning Issue Detected');
            expect(notifications[0].action).toBeDefined();
        });

        it('should create development key warnings', () => {
            const id = manager.developmentKeyWarning('Clerk', 'test');

            const notifications = manager.getNotifications();
            expect(notifications).toHaveLength(1);
            expect(notifications[0].type).toBe('development-key');
            expect(notifications[0].title).toBe('Development Key Detected');
        });
    });
});

describe('notify utility functions', () => {
    const originalEnv = process.env.NODE_ENV;

    beforeEach(() => {
        process.env.NODE_ENV = 'development';
    });

    afterEach(() => {
        process.env.NODE_ENV = originalEnv;
    });

    it('should provide warning utility', () => {
        const id = notify.warning('Test Warning', 'Test message');
        expect(id).toBeTruthy();
    });

    it('should provide info utility', () => {
        const id = notify.info('Test Info', 'Test message');
        expect(id).toBeTruthy();
    });

    it('should provide error utility', () => {
        const id = notify.error('Test Error', 'Test message');
        expect(id).toBeTruthy();
    });

    it('should provide positioning utility', () => {
        const element = document.createElement('div');
        const id = notify.positioning(element, 'Issue', 'Suggestion');
        expect(id).toBeTruthy();
    });

    it('should provide development key utility', () => {
        const id = notify.developmentKey('Service', 'test');
        expect(id).toBeTruthy();
    });
});