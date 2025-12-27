"use client";

import { GlobalSocketNotifications } from "./GlobalSocketNotifications";

export function SocketNotificationsWrapper() {
    // Hide connection badge on all pages, only show notifications
    return <GlobalSocketNotifications showConnectionBadge={false} />;
}
