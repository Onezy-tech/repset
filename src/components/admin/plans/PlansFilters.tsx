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
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 sticky top-0 z-50">
            {/* Search Bar */}
            <div className="flex flex-col lg:flex-row gap-4 mb-6">
                <div className="flex-1 relative">
                    <i className="ri-search-line absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                    <input
                        type="text"
                        placeholder="Search plans by name..."
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => onSearchChange('')}
                            className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                        >
                            <i className="ri-close-line"></i>
                        </button>
                    )}
                </div>

                {/* View Mode Toggle */}
                <div className="flex bg-gray-800/50 rounded-xl p-1 border border-gray-700">
                    <button
                        onClick={() => onViewModeChange('grid')}
                        className={`px-4 py-2 rounded-lg transition-all whitespace-nowrap ${viewMode === 'grid'
                                ? 'bg-red-500 text-white'
                                : 'text-gray-400 hover:text-white'
                            }`}
                    >
                        <i className="ri-grid-line mr-2"></i>
                        Grid
                    </button>
                    <button
                        onClick={() => onViewModeChange('table')}
                        className={`px-4 py-2 rounded-lg transition-all whitespace-nowrap ${viewMode === 'table'
                                ? 'bg-red-500 text-white'
                                : 'text-gray-400 hover:text-white'
                            }`}
                    >
                        <i className="ri-list-check mr-2"></i>
                        Table
                    </button>
                </div>
            </div>

            {/* Filters Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
                {/* Duration Filter */}
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Duration</label>
                    <select
                        value={filters.duration}
                        onChange={(e) => updateFilter('duration', e.target.value)}
                        className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 pr-8"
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
                    <label className="block text-sm font-medium text-gray-400 mb-2">Price Range</label>
                    <select
                        value={filters.priceRange}
                        onChange={(e) => updateFilter('priceRange', e.target.value)}
                        className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 pr-8"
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
                    <label className="block text-sm font-medium text-gray-400 mb-2">Status</label>
                    <select
                        value={filters.status}
                        onChange={(e) => updateFilter('status', e.target.value)}
                        className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 pr-8"
                    >
                        <option value="all">All Plans</option>
                        <option value="active">Active</option>
                        <option value="archived">Archived</option>
                    </select>
                </div>

                {/* Sort By */}
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Sort By</label>
                    <select
                        value={sortBy}
                        onChange={(e) => onSortChange(e.target.value)}
                        className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 pr-8"
                    >
                        <option value="popular">Most Popular</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                        <option value="duration">Duration</option>
                        <option value="newest">Newest First</option>
                    </select>
                </div>

                {/* Has Active Subscriptions */}
                <div className="flex items-end">
                    <label className="flex items-center space-x-3 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={filters.hasActiveSubs}
                            onChange={(e) => updateFilter('hasActiveSubs', e.target.checked)}
                            className="w-5 h-5 text-red-500 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2"
                        />
                        <span className="text-sm text-gray-300">Has Active Subs</span>
                    </label>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                    <button className="px-4 py-2 bg-gray-800/50 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700/50 transition-colors text-sm whitespace-nowrap">
                        Popular Plans
                    </button>
                    <button className="px-4 py-2 bg-gray-800/50 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700/50 transition-colors text-sm whitespace-nowrap">
                        Monthly Plans
                    </button>
                    <button className="px-4 py-2 bg-gray-800/50 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700/50 transition-colors text-sm whitespace-nowrap">
                        Premium Plans
                    </button>
                </div>

                {hasActiveFilters && (
                    <button
                        onClick={clearFilters}
                        className="text-red-400 hover:text-red-300 text-sm font-medium flex items-center gap-1 whitespace-nowrap"
                    >
                        <i className="ri-close-line"></i>
                        Clear Filters
                    </button>
                )}
            </div>
        </div>
    );
}