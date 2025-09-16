'use client';

import { devNotifications, type DevNotification } from '@/lib/dev-utils/dev-notifications';
import { useEffect, useState } from 'react';

/**
 * React component for development notifications
 * Only renders in development mode
 */
export function DevNotifications() {
    const [notifications, setNotifications] = useState<DevNotification[]>([]);

    useEffect(() => {
        // Only render in development mode
        if (process.env.NODE_ENV !== 'development') {
            return;
        }

        // Subscribe to notification changes
        const unsubscribe = devNotifications.subscribe(setNotifications);

        // Get initial notifications
        setNotifications(devNotifications.getNotifications());

        return unsubscribe;
    }, []);

    // Don't render anything in production
    if (process.env.NODE_ENV !== 'development' || notifications.length === 0) {
        return null;
    }

    return (
        <div className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none">
            {notifications.map((notification) => (
                <DevNotificationItem
                    key={notification.id}
                    notification={notification}
                    onDismiss={() => devNotifications.dismiss(notification.id)}
                    onHide={() => devNotifications.hide(notification.id)}
                />
            ))}
        </div>
    );
}

interface DevNotificationItemProps {
    notification: DevNotification;
    onDismiss: () => void;
    onHide: () => void;
}

function DevNotificationItem({ notification, onDismiss, onHide }: DevNotificationItemProps) {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        // Animate in
        const timer = setTimeout(() => setIsVisible(true), 10);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        // Auto-hide if enabled
        if (notification.autoHide && notification.hideAfter) {
            const timer = setTimeout(() => {
                setIsVisible(false);
                setTimeout(onHide, 300); // Wait for animation
            }, notification.hideAfter);

            return () => clearTimeout(timer);
        }

        // Return empty cleanup function if no timer is set
        return () => { };
    }, [notification.autoHide, notification.hideAfter, onHide]);

    const getTypeStyles = () => {
        const baseStyles = "border-l-4 bg-white shadow-lg rounded-lg";

        switch (notification.type) {
            case 'error':
                return `${baseStyles} border-red-500`;
            case 'warning':
                return `${baseStyles} border-yellow-500`;
            case 'info':
                return `${baseStyles} border-blue-500`;
            case 'success':
                return `${baseStyles} border-green-500`;
            case 'positioning':
                return `${baseStyles} border-purple-500`;
            case 'development-key':
                return `${baseStyles} border-orange-500`;
            default:
                return `${baseStyles} border-gray-300`;
        }
    };

    const getTypeIcon = () => {
        switch (notification.type) {
            case 'error':
                return '❌';
            case 'warning':
                return '⚠️';
            case 'info':
                return 'ℹ️';
            case 'success':
                return '✅';
            case 'positioning':
                return '📐';
            case 'development-key':
                return '🔑';
            default:
                return '📢';
        }
    };

    const getPriorityStyles = () => {
        switch (notification.priority) {
            case 'high':
                return 'ring-2 ring-red-200';
            case 'medium':
                return 'ring-1 ring-yellow-200';
            default:
                return '';
        }
    };

    return (
        <div
            className={`
        ${getTypeStyles()}
        ${getPriorityStyles()}
        max-w-sm p-4 pointer-events-auto
        transform transition-all duration-300 ease-out
        ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
      `}
        >
            <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                    <span className="text-lg flex-shrink-0 mt-0.5">
                        {getTypeIcon()}
                    </span>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                            <h4 className="text-sm font-semibold text-gray-900 truncate">
                                {notification.title}
                            </h4>
                            {notification.count && notification.count > 1 && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                    {notification.count}
                                </span>
                            )}
                        </div>

                        <p className="text-sm text-gray-600 mt-1">
                            {notification.message}
                        </p>

                        {notification.details && (
                            <p className="text-xs text-gray-500 mt-2">
                                💡 {notification.details}
                            </p>
                        )}

                        {notification.action && (
                            <button
                                onClick={() => {
                                    notification.action!.handler();
                                    onHide();
                                }}
                                className={`
                  mt-3 px-3 py-1 text-xs font-medium rounded
                  ${notification.action.style === 'danger'
                                        ? 'bg-red-600 text-white hover:bg-red-700'
                                        : 'bg-blue-600 text-white hover:bg-blue-700'
                                    }
                  transition-colors duration-200
                `}
                            >
                                {notification.action.label}
                            </button>
                        )}
                    </div>
                </div>

                {notification.dismissible && (
                    <button
                        onClick={onDismiss}
                        className="ml-2 flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                        aria-label="Dismiss notification"
                    >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path
                                fillRule="evenodd"
                                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                                clipRule="evenodd"
                            />
                        </svg>
                    </button>
                )}
            </div>

            <div className="mt-2 text-xs text-gray-400">
                {notification.timestamp.toLocaleTimeString()}
            </div>
        </div>
    );
}

/**
 * Hook for using development notifications in React components
 */
export function useDevNotifications() {
    const [notifications, setNotifications] = useState<DevNotification[]>([]);

    useEffect(() => {
        if (process.env.NODE_ENV !== 'development') {
            return;
        }

        const unsubscribe = devNotifications.subscribe(setNotifications);
        setNotifications(devNotifications.getNotifications());

        return unsubscribe;
    }, []);

    return {
        notifications,
        show: devNotifications.show.bind(devNotifications),
        hide: devNotifications.hide.bind(devNotifications),
        dismiss: devNotifications.dismiss.bind(devNotifications),
        clear: devNotifications.clear.bind(devNotifications),
        warning: devNotifications.warning.bind(devNotifications),
        info: devNotifications.info.bind(devNotifications),
        error: devNotifications.error.bind(devNotifications),
    };
}