'use client';


interface PlansFiltersProps {
    searchQuery: string;
    onSearchChange: (query: string) => void;
    filters: {
        duration: string;
        priceRange: string;
        hasActiveSubs: boolean;
        status: string;
    };
    onFiltersChange: (filters: any) => void;
    sortBy: string;
    onSortChange: (sort: string) => void;
    viewMode: 'grid' | 'table';
    onViewModeChange: (mode: 'grid' | 'table') => void;
}

export default function PlansFilters({
    searchQuery,
    onSearchChange,
    filters,
    onFiltersChange,
    sortBy,
    onSortChange,
    viewMode,
    onViewModeChange
}: PlansFiltersProps) {
    const updateFilter = (key: string, value: any) => {
        onFiltersChange({ ...filters, [key]: value });
    };

    const clearFilters = () => {
        onFiltersChange({
            duration: '',
            priceRange: '',
            hasActiveSubs: false,
            status: 'all'
        });
        onSearchChange('');
    };

    const hasActiveFilters = Object.values(filters).some(value =>
        value !== '' && value !== false && value !== 'all'
    ) || searchQuery !== '';

    return (
        <div>
            {/* Search Bar */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-4 sm:mb-6">
                <div className="flex-1 relative">
                    <i className="ri-search-line absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm sm:text-base"></i>
                    <input
                        type="text"
                        placeholder="Search plans by name..."
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-lg pl-10 sm:pl-12 pr-3 sm:pr-4 py-2 sm:py-2.5 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all duration-200 text-sm sm:text-base"
                    />
                </div>

                {/* View Mode Toggle */}
                <div className="flex bg-gray-800/50 rounded-lg p-1 border border-gray-700 w-full sm:w-auto">
                    <button
                        onClick={() => onViewModeChange('grid')}
                        className={`flex-1 sm:flex-none px-2 sm:px-3 py-2 rounded-md transition-all whitespace-nowrap text-xs sm:text-sm ${viewMode === 'grid'
                            ? 'bg-red-500 text-white'
                            : 'text-gray-400 hover:text-white'
                            }`}
                    >
                        <i className="ri-grid-line mr-1"></i>
                        <span className="hidden sm:inline">Grid</span>
                    </button>
                    <button
                        onClick={() => onViewModeChange('table')}
                        className={`flex-1 sm:flex-none px-2 sm:px-3 py-2 rounded-md transition-all whitespace-nowrap text-xs sm:text-sm ${viewMode === 'table'
                            ? 'bg-red-500 text-white'
                            : 'text-gray-400 hover:text-white'
                            }`}
                    >
                        <i className="ri-list-check mr-1"></i>
                        <span className="hidden sm:inline">Table</span>
                    </button>
                </div>
            </div>

            {/* Filters Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-4">
                {/* Sort By */}
                <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-400 mb-1 sm:mb-2">Sort By</label>
                    <select
                        value={sortBy}
                        onChange={(e) => onSortChange(e.target.value)}
                        className="w-full px-3 sm:px-4 py-2 pr-6 sm:pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-xs sm:text-sm"
                    >
                        <option value="popular">Most Popular</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                        <option value="duration">Duration</option>
                        <option value="newest">Newest First</option>
                    </select>
                </div>

                {/* Duration Filter */}
                <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-400 mb-1 sm:mb-2">Duration</label>
                    <select
                        value={filters.duration}
                        onChange={(e) => updateFilter('duration', e.target.value)}
                        className="w-full px-3 sm:px-4 py-2 pr-6 sm:pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-xs sm:text-sm"
                    >
                        <option value="">All Durations</option>
                        <option value="30">Monthly (30 days)</option>
                        <option value="90">Quarterly (90 days)</option>
                        <option value="180">Half-yearly (180 days)</option>
                        <option value="365">Yearly (365 days)</option>
                    </select>
                </div>

                {/* Price Range Filter */}
                <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-400 mb-1 sm:mb-2">Price Range</label>
                    <select
                        value={filters.priceRange}
                        onChange={(e) => updateFilter('priceRange', e.target.value)}
                        className="w-full px-3 sm:px-4 py-2 pr-6 sm:pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-xs sm:text-sm"
                    >
                        <option value="">All Prices</option>
                        <option value="0-2000">Under ₹2,000</option>
                        <option value="2000-5000">₹2,000 - ₹5,000</option>
                        <option value="5000-10000">₹5,000 - ₹10,000</option>
                        <option value="10000+">Above ₹10,000</option>
                    </select>
                </div>

                {/* Status Filter */}
                <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-400 mb-1 sm:mb-2">Status</label>
                    <select
                        value={filters.status}
                        onChange={(e) => updateFilter('status', e.target.value)}
                        className="w-full px-3 sm:px-4 py-2 pr-6 sm:pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-xs sm:text-sm"
                    >
                        <option value="all">All Plans</option>
                        <option value="active">Active</option>
                        <option value="archived">Archived</option>
                    </select>
                </div>

                {/* Has Active Subscriptions */}
                <div className="flex items-end sm:col-span-2 md:col-span-1">
                    <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={filters.hasActiveSubs}
                            onChange={(e) => updateFilter('hasActiveSubs', e.target.checked)}
                            className="w-3 h-3 sm:w-4 sm:h-4 text-red-500 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2"
                        />
                        <span className="text-xs sm:text-sm text-gray-300">Has Active Subs</span>
                    </label>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    <button
                        onClick={() => onSortChange('popular')}
                        className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg transition-all duration-200 text-xs sm:text-sm whitespace-nowrap ${sortBy === 'popular'
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                            : 'bg-gray-800/30 border border-gray-700/50 text-gray-300 hover:bg-gray-800/50'
                            }`}
                    >
                        Popular Plans
                    </button>
                    <button
                        onClick={() => updateFilter('duration', '30')}
                        className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg transition-all duration-200 text-xs sm:text-sm whitespace-nowrap ${filters.duration === '30'
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                            : 'bg-gray-800/30 border border-gray-700/50 text-gray-300 hover:bg-gray-800/50'
                            }`}
                    >
                        Monthly Plans
                    </button>
                    <button
                        onClick={() => updateFilter('priceRange', '5000+')}
                        className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg transition-all duration-200 text-xs sm:text-sm whitespace-nowrap ${filters.priceRange === '5000+'
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                            : 'bg-gray-800/30 border border-gray-700/50 text-gray-300 hover:bg-gray-800/50'
                            }`}
                    >
                        Premium Plans
                    </button>
                </div>

                {hasActiveFilters && (
                    <button
                        onClick={clearFilters}
                        className="text-red-400 hover:text-red-300 text-xs sm:text-sm font-medium flex items-center gap-1 whitespace-nowrap transition-colors duration-200 self-end sm:self-auto"
                    >
                        <i className="ri-close-line"></i>
                        Clear Filters
                    </button>
                )}
            </div>
        </div>
    );
}