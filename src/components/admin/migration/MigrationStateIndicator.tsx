
interface MigrationStateIndicatorProps {
    hasSavedState: boolean;
    lastSavedTime: string | null;
    currentStep: number;
}

export default function MigrationStateIndicator({
    hasSavedState,
    lastSavedTime,
    currentStep
}: MigrationStateIndicatorProps) {
    if (!hasSavedState) return null;

    return (
        <div className="mb-4 flex items-center justify-end animate-in slide-in-from-right-2 duration-300">
            <div className="flex items-center gap-3 text-sm bg-gray-800/50 px-3 py-2 rounded-lg border border-gray-700/50">
                <div className="flex items-center gap-2 text-gray-400">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" aria-hidden="true"></div>
                    <i className="ri-save-line text-green-400" aria-hidden="true"></i>
                    <span>Auto-saved</span>
                </div>
                {lastSavedTime && (
                    <span className="text-gray-500 text-xs">• {lastSavedTime}</span>
                )}
                <div className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs font-medium">
                    Step {currentStep}/3
                </div>
            </div>
        </div>
    );
}