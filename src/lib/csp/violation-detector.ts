export interface CSPViolationEvent {
    blockedURI: string;
    violatedDirective: string;
    originalPolicy: string;
    timestamp: Date;
    userAgent: string;
    documentURI: string;
    referrer: string;
    lineNumber?: number;
    columnNumber?: number;
    sourceFile?: string;
}

export interface CSPViolationReport {
    'csp-report': {
        'blocked-uri': string;
        'violated-directive': string;
        'original-policy': string;
        'document-uri': string;
        referrer: string;
        'line-number'?: number;
        'column-number'?: number;
        'source-file'?: string;
    };
}

export class CSPViolationDetector {
    private violations: CSPViolationEvent[] = [];
    private listeners: ((violation: CSPViolationEvent) => void)[] = [];

    constructor() {
        this.setupViolationListener();
    }

    private setupViolationListener(): void {
        if (typeof document !== 'undefined') {
            document.addEventListener('securitypolicyviolation', (event) => {
                const violation: CSPViolationEvent = {
                    blockedURI: event.blockedURI,
                    violatedDirective: event.violatedDirective,
                    originalPolicy: event.originalPolicy,
                    timestamp: new Date(),
                    userAgent: navigator.userAgent,
                    documentURI: event.documentURI,
                    referrer: event.referrer,
                    lineNumber: event.lineNumber,
                    columnNumber: event.columnNumber,
                    sourceFile: event.sourceFile,
                };

                this.recordViolation(violation);
            });
        }
    }

    private recordViolation(violation: CSPViolationEvent): void {
        this.violations.push(violation);
        this.notifyListeners(violation);
    }

    private notifyListeners(violation: CSPViolationEvent): void {
        this.listeners.forEach(listener => {
            try {
                listener(violation);
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error in CSP violation listener:', error);
            }
        });
    }

    public onViolation(callback: (violation: CSPViolationEvent) => void): () => void {
        this.listeners.push(callback);

        // Return unsubscribe function
        return () => {
            const index = this.listeners.indexOf(callback);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    public getViolations(): CSPViolationEvent[] {
        return [...this.violations];
    }

    public getViolationsByDirective(directive: string): CSPViolationEvent[] {
        return this.violations.filter(v => v.violatedDirective.includes(directive));
    }

    public getViolationsByURI(uri: string): CSPViolationEvent[] {
        return this.violations.filter(v => v.blockedURI.includes(uri));
    }

    public clearViolations(): void {
        this.violations = [];
    }

    public isClerkTelemetryBlocked(): boolean {
        return this.violations.some(v =>
            v.blockedURI.includes('clerk-telemetry.com') ||
            v.blockedURI.includes('clerk.com')
        );
    }

    public isMapsAPIBlocked(): boolean {
        return this.violations.some(v =>
            v.blockedURI.includes('maps.googleapis.com') ||
            v.blockedURI.includes('maps.gstatic.com')
        );
    }

    public getViolationSummary(): {
        total: number;
        byDirective: Record<string, number>;
        byDomain: Record<string, number>;
    } {
        const summary = {
            total: this.violations.length,
            byDirective: {} as Record<string, number>,
            byDomain: {} as Record<string, number>,
        };

        this.violations.forEach(violation => {
            // Count by directive
            const directive = violation.violatedDirective.split(' ')[0];
            if (directive) {
                summary.byDirective[directive] = (summary.byDirective[directive] || 0) + 1;
            }

            // Count by domain
            try {
                const url = new URL(violation.blockedURI);
                const domain = url.hostname;
                summary.byDomain[domain] = (summary.byDomain[domain] || 0) + 1;
            } catch {
                // Handle non-URL blocked URIs (like 'inline', 'eval', etc.)
                summary.byDomain[violation.blockedURI] = (summary.byDomain[violation.blockedURI] || 0) + 1;
            }
        });

        return summary;
    }
}

// Singleton instance for global use
export const cspViolationDetector = new CSPViolationDetector();
