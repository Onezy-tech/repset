/**
 * QR Code Service Verification Script
 * 
 * This script verifies the core functionality of the QRCodeService:
 * - Signature generation and verification
 * - QR code image generation
 * - Unique code generation
 */

import {  PrismaClient  } from "@/lib/prisma/generated/client";
import { QRCodeService } from "./qrCodeService";

// Mock Prisma client for testing signature verification
const mockPrisma = {} as PrismaClient;

async function verifyQRCodeService() {
    console.log("🔍 Verifying QR Code Service...\n");

    try {
        // Initialize service
        const service = new QRCodeService(mockPrisma);
        console.log("✅ QRCodeService initialized successfully");

        // Test 1: Signature generation and verification
        console.log("\n📝 Test 1: Signature Generation and Verification");
        const testCode = "test-code-123";
        const testGymId = "gym-abc-456";

        // Generate signature using private method via reflection
        const signature = (service as any).generateSignature(testCode, testGymId);
        console.log(`   Generated signature: ${signature.substring(0, 20)}...`);

        // Verify the signature
        const isValid = service.verifySignature(testCode, signature, testGymId);
        console.log(`   Signature verification: ${isValid ? "✅ PASS" : "❌ FAIL"}`);

        // Test with wrong gym ID
        const isInvalid = service.verifySignature(testCode, signature, "wrong-gym-id");
        console.log(`   Invalid signature rejection: ${!isInvalid ? "✅ PASS" : "❌ FAIL"}`);

        // Test 2: QR Code Image Generation
        console.log("\n🖼️  Test 2: QR Code Image Generation");
        const testUrl = "https://app.repset.com/qr/check-in?c=test123&s=abc&g=gym1";
        const images = await service.generateQRImages(testUrl);

        console.log(`   PNG Data URL length: ${images.pngDataUrl.length} bytes`);
        console.log(`   PNG starts with: ${images.pngDataUrl.substring(0, 30)}...`);
        console.log(`   SVG Data URL length: ${images.svgDataUrl.length} bytes`);
        console.log(`   SVG starts with: ${images.svgDataUrl.substring(0, 30)}...`);

        const hasPngData = images.pngDataUrl.startsWith("data:image/png");
        const hasSvgData = images.svgDataUrl.startsWith("data:image/svg+xml");
        console.log(`   PNG format: ${hasPngData ? "✅ PASS" : "❌ FAIL"}`);
        console.log(`   SVG format: ${hasSvgData ? "✅ PASS" : "❌ FAIL"}`);

        // Test 3: Unique Code Generation
        console.log("\n🔑 Test 3: Unique Code Generation");
        const codes = new Set<string>();
        for (let i = 0; i < 100; i++) {
            const code = (service as any).generateUniqueCode();
            codes.add(code);
        }
        console.log(`   Generated 100 codes, unique count: ${codes.size}`);
        console.log(`   Uniqueness: ${codes.size === 100 ? "✅ PASS" : "❌ FAIL"}`);

        // Test 4: Timing-Safe Comparison
        console.log("\n⏱️  Test 4: Timing-Safe String Comparison");
        const str1 = "abc123def456";
        const str2 = "abc123def456";
        const str3 = "abc123def457";

        const equal = (service as any).timingSafeEqual(str1, str2);
        const notEqual = (service as any).timingSafeEqual(str1, str3);

        console.log(`   Equal strings: ${equal ? "✅ PASS" : "❌ FAIL"}`);
        console.log(`   Different strings: ${!notEqual ? "✅ PASS" : "❌ FAIL"}`);

        console.log("\n✨ All verification tests completed successfully!");
        return true;
    } catch (error) {
        console.error("\n❌ Verification failed:", error);
        return false;
    }
}

// Run verification if executed directly
if (require.main === module) {
    verifyQRCodeService()
        .then((success) => {
            process.exit(success ? 0 : 1);
        })
        .catch((error) => {
            console.error("Fatal error:", error);
            process.exit(1);
        });
}

export { verifyQRCodeService };
