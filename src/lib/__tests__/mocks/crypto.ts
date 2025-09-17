import { vi } from 'vitest';

// Create a comprehensive crypto mock
export const createCryptoMock = () => ({
    createHmac: vi.fn().mockReturnValue({
        update: vi.fn().mockReturnThis(),
        digest: vi.fn().mockReturnValue('mocked-hash-signature'),
    }),
    randomBytes: vi.fn().mockReturnValue(Buffer.from('mocked-random-bytes-16-chars')),
    scryptSync: vi.fn().mockReturnValue(Buffer.from('mocked-key-32-characters-long-test')),
    createCipherGCM: vi.fn().mockReturnValue({
        update: vi.fn().mockReturnValue(Buffer.from('encrypted')),
        final: vi.fn().mockReturnValue(Buffer.from('data')),
        getAuthTag: vi.fn().mockReturnValue(Buffer.from('auth-tag-16-chars')),
    }),
    createDecipherGCM: vi.fn().mockReturnValue({
        setAuthTag: vi.fn(),
        update: vi.fn().mockReturnValue(Buffer.from('decrypted')),
        final: vi.fn().mockReturnValue(Buffer.from('data')),
    }),
    timingSafeEqual: vi.fn().mockReturnValue(true),
    constants: {
        SSL_OP_NO_TLSv1: 0x04000000,
        SSL_OP_NO_TLSv1_1: 0x10000000,
    },
});

// Mock the entire crypto module
export const mockCrypto = createCryptoMock();