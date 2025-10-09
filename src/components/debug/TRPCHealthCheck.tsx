"use client";


export function TRPCHealthCheck() {
    // TODO: Add health router to tRPC setup
    return (
        <div className="p-4 border rounded-lg bg-gray-50">
            <h3 className="text-lg font-semibold mb-4">tRPC Health Check</h3>
            <p className="text-yellow-600">⚠️ Health check disabled - health router not implemented</p>
        </div>
    );
}