/**
 * WhatsApp Message Queue Manager
 * Handles background message sending with persistence and offline support
 */

export interface QueuedMessage {
    id: string;
    gymId: string;
    memberId: string;
    memberName: string;
    phone?: string;
    message: string;
    status: 'pending' | 'sending' | 'sent' | 'failed';
    error?: string;
    attempts: number;
    createdAt: number;
    sentAt?: number;
}

export interface QueueState {
    id: string;
    messages: QueuedMessage[];
    currentIndex: number;
    isProcessing: boolean;
    isAborted: boolean;
    totalSent: number;
    totalFailed: number;
    createdAt: number;
}

const STORAGE_KEY = 'whatsapp_message_queue';
const MAX_ATTEMPTS = 3;

export class WhatsAppQueueManager {
    private static instance: WhatsAppQueueManager;
    private queue: QueueState | null = null;
    private isProcessing = false;
    private abortController: AbortController | null = null;
    private listeners: Set<(queue: QueueState) => void> = new Set();

    private constructor() {
        this.loadQueue();
        // Resume processing if there's a pending queue
        if (this.queue && !this.queue.isAborted && this.queue.isProcessing) {
            this.resumeProcessing();
        }
    }

    static getInstance(): WhatsAppQueueManager {
        if (!WhatsAppQueueManager.instance) {
            WhatsAppQueueManager.instance = new WhatsAppQueueManager();
        }
        return WhatsAppQueueManager.instance;
    }

    /**
     * Subscribe to queue updates
     */
    subscribe(listener: (queue: QueueState) => void): () => void {
        this.listeners.add(listener);
        // Immediately notify with current state
        if (this.queue) {
            listener(this.queue);
        }
        return () => {
            this.listeners.delete(listener);
        };
    }

    /**
     * Notify all listeners of queue changes
     */
    private notifyListeners() {
        if (this.queue) {
            // Force a new object reference to trigger React re-renders
            const queueCopy = JSON.parse(JSON.stringify(this.queue));
            this.listeners.forEach(listener => {
                try {
                    listener(queueCopy);
                } catch (error) {
                    console.error('Error in queue listener:', error);
                }
            });
        }
    }

    /**
     * Create a new message queue
     */
    createQueue(
        gymId: string,
        members: Array<{ id: string; name: string; phone?: string }>,
        message: string
    ): string {
        const queueId = `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        const messages: QueuedMessage[] = members.map(member => ({
            id: `msg_${member.id}_${Date.now()}`,
            gymId,
            memberId: member.id,
            memberName: member.name,
            phone: member.phone,
            message,
            status: member.phone ? 'pending' : 'failed',
            error: member.phone ? undefined : 'No phone number available',
            attempts: 0,
            createdAt: Date.now(),
        }));

        this.queue = {
            id: queueId,
            messages,
            currentIndex: 0,
            isProcessing: false,
            isAborted: false,
            totalSent: 0,
            totalFailed: messages.filter(m => !m.phone).length,
            createdAt: Date.now(),
        };

        this.saveQueue();
        this.notifyListeners();
        return queueId;
    }

    /**
     * Start processing the queue
     */
    async startProcessing(
        sendMessageFn: (gymId: string, memberId: string, message: string) => Promise<{ success: boolean; data?: any }>
    ): Promise<void> {
        if (!this.queue || this.isProcessing) {
            return;
        }

        this.isProcessing = true;
        this.queue.isProcessing = true;
        this.abortController = new AbortController();
        this.saveQueue();
        this.notifyListeners();

        await this.processQueue(sendMessageFn);
    }

    /**
     * Resume processing after page reload or connection restore
     */
    private async resumeProcessing() {
        if (!this.queue || this.isProcessing) {
            return;
        }

        // Check if there are pending messages
        const hasPending = this.queue.messages.some(
            m => m.status === 'pending' || m.status === 'sending'
        );

        if (hasPending) {
            console.log('Resuming WhatsApp queue processing...');
            // Reset any "sending" status to "pending"
            this.queue.messages.forEach(msg => {
                if (msg.status === 'sending') {
                    msg.status = 'pending';
                }
            });
            this.saveQueue();
            this.notifyListeners();
        }
    }

    /**
     * Process the queue
     */
    private async processQueue(
        sendMessageFn: (gymId: string, memberId: string, message: string) => Promise<{ success: boolean; data?: any }>
    ): Promise<void> {
        if (!this.queue) return;

        while (this.queue.currentIndex < this.queue.messages.length) {
            // Check if aborted
            if (this.abortController?.signal.aborted || this.queue.isAborted) {
                console.log('Queue processing aborted');
                break;
            }

            const message = this.queue.messages[this.queue.currentIndex];
            if (!message) break;

            // Skip if already sent or failed without phone
            if (message.status === 'sent' || (message.status === 'failed' && !message.phone)) {
                this.queue.currentIndex++;
                continue;
            }

            // Update status to sending
            message.status = 'sending';
            this.saveQueue();
            this.notifyListeners();

            try {
                // Check online status
                if (!navigator.onLine) {
                    console.log('Offline detected, pausing queue...');
                    message.status = 'pending';
                    this.saveQueue();
                    this.notifyListeners();

                    // Wait for online
                    await this.waitForOnline();
                    continue;
                }

                // Send message
                const result = await sendMessageFn(
                    message.gymId,
                    message.memberId,
                    message.message
                );

                if (result.success) {
                    message.status = 'sent';
                    message.sentAt = Date.now();
                    this.queue.totalSent++;
                } else {
                    message.attempts++;
                    if (message.attempts >= MAX_ATTEMPTS) {
                        message.status = 'failed';
                        message.error = result.data?.error || 'Failed after maximum attempts';
                        this.queue.totalFailed++;
                    } else {
                        message.status = 'pending';
                        message.error = result.data?.error || 'Failed, will retry';
                    }
                }
            } catch (error: any) {
                message.attempts++;
                if (message.attempts >= MAX_ATTEMPTS) {
                    message.status = 'failed';
                    message.error = error.message || 'Failed after maximum attempts';
                    this.queue.totalFailed++;
                } else {
                    message.status = 'pending';
                    message.error = error.message || 'Failed, will retry';
                }
            }

            this.queue.currentIndex++;
            this.saveQueue();
            this.notifyListeners();

            // Add random delay between messages (5-45 seconds)
            if (this.queue.currentIndex < this.queue.messages.length) {
                const minDelay = 5000;
                const maxDelay = 45000;
                const randomDelay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;

                await this.delay(randomDelay);
            }
        }

        // Mark as complete
        this.isProcessing = false;
        if (this.queue) {
            this.queue.isProcessing = false;
            this.saveQueue();
            this.notifyListeners();
        }
    }

    /**
     * Abort the current queue
     */
    abort(): void {
        if (this.queue) {
            this.queue.isAborted = true;
            this.queue.isProcessing = false;
            this.saveQueue();
            this.notifyListeners();
        }

        if (this.abortController) {
            this.abortController.abort();
        }

        this.isProcessing = false;
    }

    /**
     * Clear the queue
     */
    clearQueue(): void {
        this.queue = null;
        this.isProcessing = false;
        this.abortController = null;
        localStorage.removeItem(STORAGE_KEY);
        this.notifyListeners();
    }

    /**
     * Get current queue state
     */
    getQueue(): QueueState | null {
        return this.queue;
    }

    /**
     * Check if queue is active
     */
    isActive(): boolean {
        return this.queue !== null && !this.queue.isAborted;
    }

    /**
     * Save queue to localStorage
     */
    private saveQueue(): void {
        if (this.queue) {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(this.queue));
            } catch (error) {
                console.error('Failed to save queue to localStorage:', error);
            }
        }
    }

    /**
     * Load queue from localStorage
     */
    private loadQueue(): void {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                this.queue = JSON.parse(stored);

                // Clean up old queues (older than 24 hours)
                if (this.queue && Date.now() - this.queue.createdAt > 24 * 60 * 60 * 1000) {
                    this.clearQueue();
                }
            }
        } catch (error) {
            console.error('Failed to load queue from localStorage:', error);
            this.clearQueue();
        }
    }

    /**
     * Wait for online connection
     */
    private waitForOnline(): Promise<void> {
        return new Promise((resolve) => {
            if (navigator.onLine) {
                resolve();
                return;
            }

            const handleOnline = () => {
                window.removeEventListener('online', handleOnline);
                resolve();
            };

            window.addEventListener('online', handleOnline);
        });
    }

    /**
     * Delay helper
     */
    private delay(ms: number): Promise<void> {
        return new Promise((resolve) => {
            const timeout = setTimeout(resolve, ms);

            // Allow abort to interrupt delay
            if (this.abortController) {
                this.abortController.signal.addEventListener('abort', () => {
                    clearTimeout(timeout);
                    resolve();
                });
            }
        });
    }
}
