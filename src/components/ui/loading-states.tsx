import { motion } from 'framer-motion';

export function ExerciseCardSkeleton() {
    return (
        <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden">
            {/* Image skeleton */}
            <div className="relative aspect-[4/3] bg-gray-800/30">
                <motion.div
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="w-full h-full bg-gradient-to-r from-gray-800/50 to-gray-700/50"
                />
            </div>

            {/* Content skeleton */}
            <div className="p-4 space-y-3">
                <motion.div
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 1.5, repeat: Infinity, delay: 0.1 }}
                    className="h-5 bg-gray-800/50 rounded w-3/4"
                />
                <motion.div
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
                    className="h-4 bg-gray-800/50 rounded w-1/2"
                />
                <div className="flex gap-2">
                    <motion.div
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
                        className="h-6 bg-gray-800/50 rounded-full w-16"
                    />
                    <motion.div
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1.5, repeat: Infinity, delay: 0.4 }}
                        className="h-6 bg-gray-800/50 rounded-full w-20"
                    />
                </div>
            </div>
        </div>
    );
}

export function ExerciseGridSkeleton({ count = 12 }: { count?: number }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: count }).map((_, i) => (
                <ExerciseCardSkeleton key={i} />
            ))}
        </div>
    );
}

export function FiltersSkeleton() {
    return (
        <div className="space-y-4">
            <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="h-10 bg-gray-800/50 rounded-lg w-full"
            />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <motion.div
                        key={i}
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 }}
                        className="h-10 bg-gray-800/50 rounded-lg"
                    />
                ))}
            </div>
        </div>
    );
}

export function ApiErrorFallback({
    error,
    retry,
    title = "Something went wrong"
}: {
    error?: Error;
    retry?: () => void;
    title?: string;
}) {
    return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
                <i className="ri-error-warning-line text-2xl text-red-400"></i>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
            <p className="text-gray-400 mb-4 max-w-md">
                {error?.message || "We're having trouble loading the data. Please try again."}
            </p>
            {retry && (
                <button
                    onClick={retry}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                    Try Again
                </button>
            )}
        </div>
    );
}

export function LoadingSpinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
    // Map sizes to our unified loader sizes
    const sizeMap = {
        sm: 'xs' as const,
        md: 'sm' as const,
        lg: 'md' as const
    };

    // Use dynamic import to avoid circular dependencies
    return (
        <div className="flex items-center justify-center">
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className={`w-${size === 'sm' ? '4' : size === 'md' ? '6' : '8'} h-${size === 'sm' ? '4' : size === 'md' ? '6' : '8'} border-2 border-gray-600 border-t-red-500 rounded-full`}
            />
        </div>
    );
}
