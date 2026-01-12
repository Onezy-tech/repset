/**
 * Meta WhatsApp Business API Client
 * 
 * Handles communication with Meta's official WhatsApp Business API via Graph API
 * Requirements: 2.3, 3.4, 4.2, 17.2
 */

import type {
    WhatsAppMessageResult,
} from './types';

/**
 * Meta API Configuration
 */
const META_API_CONFIG = {
    graphApiUrl: 'https://graph.facebook.com/v18.0',
    timeout: 30000, // 30 seconds
    maxRetries: 3,
} as const;

/**
 * Template creation input
 */
export interface TemplateInput {
    name: string;
    category: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
    language: string;
    bodyText: string;
    variables?: string[];
}

/**
 * Template creation result
 */
export interface TemplateCreationResult {
    success: boolean;
    templateId?: string;
    name: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    error?: string;
}

/**
 * Template status response
 */
export interface TemplateStatusResponse {
    name: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    rejectionReason?: string;
    id?: string;
}

/**
 * Meta API Error Response
 */
interface MetaApiError {
    error: {
        message: string;
        type: string;
        code: number;
        error_subcode?: number;
        fbtrace_id?: string;
    };
}

/**
 * Meta WhatsApp API Client
 * Implements communication with Meta's official WhatsApp Business API
 */
export class MetaWhatsAppApiClient {
    private readonly graphApiUrl: string;
    private readonly timeout: number;

    constructor() {
        this.graphApiUrl = META_API_CONFIG.graphApiUrl;
        this.timeout = META_API_CONFIG.timeout;
    }

    /**
     * Send a template message via Meta WhatsApp API
     * Requirements: 2.3, 17.2
     * 
     * @param phoneId - Phone Number ID from Meta
     * @param systemToken - System User Token for authentication
     * @param recipientPhone - Recipient phone number (E.164 format)
     * @param templateName - Name of the approved template
     * @param languageCode - Template language code (e.g., 'en')
     * @param variables - Template variable values
     * @returns Message result with Meta message ID
     */
    async sendTemplateMessage(
        phoneId: string,
        systemToken: string,
        recipientPhone: string,
        templateName: string,
        languageCode: string,
        variables?: Record<string, string>
    ): Promise<WhatsAppMessageResult> {
        try {
            // Build template components
            const components = [];

            if (variables && Object.keys(variables).length > 0) {
                const parameters = Object.entries(variables)
                    .sort(([a], [b]) => parseInt(a) - parseInt(b))
                    .map(([_, value]) => ({
                        type: 'text',
                        text: value,
                    }));

                components.push({
                    type: 'body',
                    parameters,
                });
            }

            const payload = {
                messaging_product: 'whatsapp',
                to: recipientPhone,
                type: 'template',
                template: {
                    name: templateName,
                    language: {
                        code: languageCode,
                    },
                    components: components.length > 0 ? components : undefined,
                },
            };

            const url = `${this.graphApiUrl}/${phoneId}/messages`;
            const response = await this.makeRequest(url, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${systemToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                const error = data as MetaApiError;
                throw new Error(error.error?.message || 'Failed to send template message');
            }

            return {
                success: true,
                message: 'Template message sent successfully',
                phone: recipientPhone,
            };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred',
                phone: recipientPhone,
            };
        }
    }

    /**
     * Create a new message template
     * Requirements: 3.4, 17.2
     * 
     * @param wabaId - WhatsApp Business Account ID
     * @param systemToken - System User Token for authentication
     * @param template - Template input data
     * @returns Template creation result
     */
    async createTemplate(
        wabaId: string,
        systemToken: string,
        template: TemplateInput
    ): Promise<TemplateCreationResult> {
        try {
            const payload = {
                name: template.name,
                category: template.category,
                language: template.language,
                components: [
                    {
                        type: 'BODY',
                        text: template.bodyText,
                    },
                ],
            };

            const url = `${this.graphApiUrl}/${wabaId}/message_templates`;
            const response = await this.makeRequest(url, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${systemToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                const error = data as MetaApiError;
                return {
                    success: false,
                    name: template.name,
                    status: 'PENDING',
                    error: error.error?.message || 'Failed to create template',
                };
            }

            return {
                success: true,
                templateId: data.id,
                name: template.name,
                status: 'PENDING',
            };
        } catch (error) {
            return {
                success: false,
                name: template.name,
                status: 'PENDING',
                error: error instanceof Error ? error.message : 'Unknown error occurred',
            };
        }
    }

    /**
     * Get template status from Meta
     * Requirements: 4.2, 17.2
     * 
     * @param wabaId - WhatsApp Business Account ID
     * @param systemToken - System User Token for authentication
     * @param templateName - Name of the template to check
     * @returns Template status information
     */
    async getTemplateStatus(
        wabaId: string,
        systemToken: string,
        templateName: string
    ): Promise<TemplateStatusResponse> {
        try {
            const url = `${this.graphApiUrl}/${wabaId}/message_templates?name=${encodeURIComponent(templateName)}`;
            const response = await this.makeRequest(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${systemToken}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                const error = data as MetaApiError;
                throw new Error(error.error?.message || 'Failed to get template status');
            }

            // Meta returns an array of templates
            if (data.data && data.data.length > 0) {
                const template = data.data[0];
                return {
                    name: template.name,
                    status: template.status as 'PENDING' | 'APPROVED' | 'REJECTED',
                    rejectionReason: template.rejected_reason,
                    id: template.id,
                };
            }

            // Template not found
            throw new Error(`Template '${templateName}' not found`);
        } catch (error) {
            throw new Error(
                error instanceof Error
                    ? error.message
                    : 'Failed to get template status'
            );
        }
    }

    /**
     * Delete a message template
     * Requirements: 17.2
     * 
     * @param wabaId - WhatsApp Business Account ID
     * @param systemToken - System User Token for authentication
     * @param templateName - Name of the template to delete
     * @returns Success status
     */
    async deleteTemplate(
        wabaId: string,
        systemToken: string,
        templateName: string
    ): Promise<{ success: boolean; error?: string }> {
        try {
            const url = `${this.graphApiUrl}/${wabaId}/message_templates?name=${encodeURIComponent(templateName)}`;
            const response = await this.makeRequest(url, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${systemToken}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                const error = data as MetaApiError;
                return {
                    success: false,
                    error: error.error?.message || 'Failed to delete template',
                };
            }

            return {
                success: data.success === true,
            };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred',
            };
        }
    }

    /**
     * Validate credentials by making a test API call
     * Requirements: 2.3, 2.4, 17.2
     * 
     * @param phoneId - Phone Number ID
     * @param systemToken - System User Token for authentication
     * @returns Validation result with success status and error message
     */
    async validateCredentials(
        phoneId: string,
        systemToken: string
    ): Promise<{ success: boolean; error?: string }> {
        try {
            // Make a simple API call to verify credentials
            // We'll query the phone number details to validate access
            const url = `${this.graphApiUrl}/${phoneId}`;
            const response = await this.makeRequest(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${systemToken}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                const error = data as MetaApiError;
                return {
                    success: false,
                    error: error.error?.message || 'Failed to validate credentials',
                };
            }

            return {
                success: true,
            };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred',
            };
        }
    }

    /**
     * Make HTTP request to Meta Graph API with HTTPS enforcement
     * Requirements: 17.2
     * 
     * @param url - Full URL to request
     * @param options - Fetch options
     * @returns Response object
     * @throws Error if URL is not HTTPS
     */
    private async makeRequest(url: string, options: RequestInit): Promise<Response> {
        // HTTPS enforcement - Requirement 17.2
        if (!url.startsWith('https://')) {
            throw new Error('HTTPS is required for all Meta API communications');
        }

        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const response = await fetch(url, {
                ...options,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);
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
     * Validate Meta API credentials format
     * 
     * @param wabaId - WhatsApp Business Account ID (15-digit number)
     * @param phoneId - Phone Number ID (15-digit number)
     * @param systemToken - System User Token
     * @returns Validation result
     */
    validateCredentialsFormat(
        wabaId: string,
        phoneId: string,
        systemToken: string
    ): { valid: boolean; errors: string[] } {
        const errors: string[] = [];

        // Validate WABA_ID format (15-digit number)
        if (!/^\d{15}$/.test(wabaId)) {
            errors.push('WABA_ID must be a 15-digit number');
        }

        // Validate Phone_ID format (15-digit number)
        if (!/^\d{15}$/.test(phoneId)) {
            errors.push('Phone_ID must be a 15-digit number');
        }

        // Validate System_User_Token format (non-empty string)
        if (!systemToken || systemToken.trim().length === 0) {
            errors.push('System_User_Token cannot be empty');
        }

        return {
            valid: errors.length === 0,
            errors,
        };
    }
}
