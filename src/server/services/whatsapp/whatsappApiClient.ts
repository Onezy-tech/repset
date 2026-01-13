/**
 * WhatsApp BaaS API Client
 * 
 * Handles communication with the WhatsApp BaaS service hosted at https://whatsapp-baas.onezy.in/
 * Requirements: 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.6, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6
 */

import { WhatsAppConfigService } from './configService';
import { WhatsAppErrorHandler } from './errorHandler';
import type {
    BaaSAuthResponse,
    BaaSClientResponse,
    BaaSMessageResponse,
    BaaSStatusResponse,
    BulkMessageItem,
    WhatsAppCredentials
} from './types';
import type { IWhatsAppApiClient } from './whatsappServiceInterface';

export class WhatsAppApiClient implements IWhatsAppApiClient {
    private readonly baseUrl: string;
    private readonly timeout: number;

    constructor() {
        const config = WhatsAppConfigService.getInstance();
        const apiConfig = config.getApiConfig();

        this.baseUrl = apiConfig.baseUrl;
        this.timeout = apiConfig.timeout;
    }

    /**
     * Authenticate admin user with WhatsApp BaaS
     * Requirements: 1.3, 9.1, 9.2
     */
    async authenticateAdmin(username: string, password: string): Promise<{ token: string; expiresIn: number }> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const response = await this.makeRequest('/admin/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    username,
                    password,
                }),
            });

            const data = await response.json() as BaaSAuthResponse;
            this.validateResponse(data);

            if (!data.success || !data.token) {
                throw new Error('Authentication failed: Invalid credentials');
            }

            return {
                token: data.token,
                expiresIn: data.expiresIn,
            };
        }, { operation: 'authenticateAdmin', username });
    }

    /**
     * Create a new WhatsApp client
     * Requirements: 1.4, 1.5
     */
    async createClient(token: string, name: string): Promise<WhatsAppCredentials> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const response = await this.makeRequest('/admin/clients', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({
                    name,
                }),
            });

            const data = await response.json() as BaaSClientResponse;
            this.validateResponse(data);

            if (!data.success || !data.data) {
                throw new Error('Client creation failed: ' + (data.message || 'Unknown error'));
            }

            return {
                clientId: data.data.id,
                apiKey: data.data.apiKey,
            };
        }, { operation: 'createClient', clientName: name });
    }

    /**
     * Get WhatsApp connection status
     * Requirements: 2.1, 2.2
     */
    async getStatus(apiKey: string, clientId: string): Promise<{ ready: boolean; qr?: string; name?: string }> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Use query parameters as expected by the BaaS service
            const statusUrl = `/status?apiKey=${encodeURIComponent(apiKey)}&clientId=${encodeURIComponent(clientId)}`;

            // Retry mechanism for newly created clients
            const maxRetries = 3;
            const retryDelay = 30000; // 30 seconds

            for (let attempt = 1; attempt <= maxRetries; attempt++) {
                try {
                    const response = await this.makeRequest(statusUrl, {
                        method: 'GET',
                        // No Authorization header needed since we're using query params
                    });

                    const responseText = await response.text();

                    let data;
                    try {
                        data = JSON.parse(responseText) as BaaSStatusResponse;
                    } catch (parseError) {
                        throw new Error(`Invalid JSON response: ${responseText}`);
                    }

                    this.validateResponse(data);

                    return {
                        ready: data.ready,
                        qr: data.qr,
                        name: data.name,
                    };
                } catch (error) {
                    // If it's a 404 and we have retries left, wait and retry
                    if (error instanceof Error &&
                        error.message.includes('404') &&
                        attempt < maxRetries) {
                        await new Promise(resolve => setTimeout(resolve, retryDelay));
                        continue;
                    }

                    // If it's the last attempt or not a 404, throw the error
                    throw error;
                }
            }

            // This should never be reached, but just in case
            throw new Error('All retry attempts failed');
        }, { operation: 'getStatus', clientId });
    }

    /**
     * Disconnect WhatsApp client
     * Requirements: 2.6
     */
    async disconnect(apiKey: string, clientId: string): Promise<void> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Send apiKey and clientId in the request body (matching working pattern)
            const requestBody = {
                apiKey,
                clientId,
            };

            const response = await this.makeRequest('/disconnect', {
                method: 'POST',
                body: JSON.stringify(requestBody),
            });

            const data = await response.json();
            this.validateResponse(data);
        }, { operation: 'disconnect', clientId });
    }

    /**
     * Send a single WhatsApp message
     * Requirements: 4.3, 4.4, 4.5, 4.6
     */
    async sendMessage(
        apiKey: string,
        clientId: string,
        number: string,
        message: string
    ): Promise<{ message: string; success?: boolean }> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Validate inputs
            if (!apiKey || !clientId || !number || !message) {
                throw new Error('Missing required parameters for sendMessage');
            }

            // Send apiKey and clientId in the request body (matching working test)
            const requestBody = {
                apiKey,
                clientId,
                number,
                message,
            };

            // Debug log the request details (with masked sensitive data)
            console.log('Preparing to send WhatsApp message:', {
                endpoint: '/send',
                clientId: clientId.substring(0, 8) + '...',
                clientIdLength: clientId.length,
                apiKeyPrefix: apiKey.substring(0, 4),
                apiKeyLength: apiKey.length,
                number: number.replace(/\d(?=\d{2})/g, '*'),
                messageLength: message.length,
                messagePreview: message.substring(0, 20) + '...'
            });

            const response = await this.makeRequest('/send', {
                method: 'POST',
                body: JSON.stringify(requestBody),
            });

            const data = await response.json() as BaaSMessageResponse;
            this.validateResponse(data);

            return {
                message: data.message,
                success: data.success,
            };
        }, { operation: 'sendMessage', clientId, number: this.maskPhoneNumber(number) });
    }

    /**
     * Send bulk WhatsApp messages
     * Requirements: 5.4, 5.5, 5.6, 5.7
     */
    async sendBulkMessages(
        apiKey: string,
        clientId: string,
        messages: Array<{ number: string; message: string }>
    ): Promise<{ message: string; success?: boolean }> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const bulkMessages: BulkMessageItem[] = messages.map(msg => ({
                number: msg.number,
                message: msg.message,
            }));

            // Send apiKey and clientId in the request body (matching working pattern)
            const requestBody = {
                apiKey,
                clientId,
                messages: bulkMessages,
            };

            const response = await this.makeRequest('/send-bulk', {
                method: 'POST',
                body: JSON.stringify(requestBody),
            });

            const data = await response.json() as BaaSMessageResponse;
            this.validateResponse(data);

            return {
                message: data.message,
                success: data.success,
            };
        }, {
            operation: 'sendBulkMessages',
            clientId,
            messageCount: messages.length,
            numbers: messages.map(m => this.maskPhoneNumber(m.number))
        });
    }

    /**
     * Make HTTP request to WhatsApp BaaS API
     * Requirements: 8.1, 8.2, 8.3, 8.4
     */
    private async makeRequest(endpoint: string, options: RequestInit): Promise<Response> {
        const url = `${this.baseUrl}${endpoint}`;

        // Set default headers
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...options.headers,
        };

        // Log request details (mask sensitive data)
        console.log('WhatsApp BaaS Request:', {
            method: options.method,
            url: url,
            hasBody: !!options.body,
            bodyLength: options.body ? String(options.body).length : 0,
        });

        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const response = await fetch(url, {
                ...options,
                headers,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            // Check for HTTP errors
            if (!response.ok) {
                const errorText = await response.text();

                // Log the full error response for debugging
                console.error('WhatsApp BaaS API Error:', {
                    status: response.status,
                    statusText: response.statusText,
                    url: url,
                    method: options.method,
                    responseBody: errorText,
                    requestBody: options.body ? JSON.parse(String(options.body)) : null,
                });

                let errorMessage = `HTTP ${response.status}: ${response.statusText}`;

                try {
                    const errorData = JSON.parse(errorText);
                    errorMessage = errorData.message || errorData.error || errorMessage;

                    // If there's more detailed error info, include it
                    if (errorData.details) {
                        errorMessage += ` - ${errorData.details}`;
                    }
                } catch {
                    // If not JSON, use the text as error message
                    if (errorText) {
                        errorMessage = `${errorMessage} - ${errorText}`;
                    }
                }

                throw new Error(errorMessage);
            }

            return response;
        } catch (error) {
            clearTimeout(timeoutId);

            if (error instanceof Error && error.name === 'AbortError') {
                throw new Error('Request timeout');
            }

            throw error;
        }
    }

    /**
     * Validate API response structure
     * Requirements: 8.1, 8.6
     */
    private validateResponse(data: any): void {
        if (!data) {
            throw new Error('Empty response from WhatsApp BaaS');
        }

        // Check for explicit error responses
        if (data.error) {
            throw new Error(data.error);
        }

        // Check for success field if present
        if (data.hasOwnProperty('success') && !data.success) {
            throw new Error(data.message || 'Operation failed');
        }
    }

    /**
     * Mask phone number for logging (security)
     * Requirements: 8.7
     */
    private maskPhoneNumber(number: string): string {
        if (!number || number.length < 4) {
            return '****';
        }

        const start = number.substring(0, 2);
        const end = number.substring(number.length - 2);
        const middle = '*'.repeat(number.length - 4);

        return `${start}${middle}${end}`;
    }

    /**
     * Get API client health status
     * Useful for monitoring and debugging
     */
    async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; timestamp: string; baseUrl: string }> {
        try {
            const response = await this.makeRequest('/health', {
                method: 'GET',
            });

            return {
                status: response.ok ? 'healthy' : 'unhealthy',
                timestamp: new Date().toISOString(),
                baseUrl: this.baseUrl,
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                timestamp: new Date().toISOString(),
                baseUrl: this.baseUrl,
            };
        }
    }

    /**
     * Get client information
     * Requirements: 7.3, 7.4
     */
    async getClientInfo(apiKey: string, clientId: string): Promise<{
        id: string;
        name: string;
        createdAt: string;
        status: string;
    }> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const response = await this.makeRequest(`/client/${clientId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                },
            });

            const data = await response.json();
            this.validateResponse(data);

            return {
                id: data.id,
                name: data.name,
                createdAt: data.createdAt,
                status: data.status,
            };
        }, { operation: 'getClientInfo', clientId });
    }

    /**
     * Delete WhatsApp client
     * Requirements: 7.5
     */
    async deleteClient(token: string, clientId: string): Promise<void> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const response = await this.makeRequest(`/admin/clients/${clientId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();
            this.validateResponse(data);
        }, { operation: 'deleteClient', clientId });
    }

    /**
     * List all clients for admin
     * Requirements: 7.6
     */
    async listClients(token: string): Promise<Array<{
        id: string;
        name: string;
        createdAt: string;
        status: string;
    }>> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const response = await this.makeRequest('/admin/clients', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();
            this.validateResponse(data);

            return data.clients || [];
        }, { operation: 'listClients' });
    }
}
