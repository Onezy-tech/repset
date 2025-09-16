
export default function PlansStats() {
    const stats = [
        {
            label: 'Total Plans',
            value: '12',
            change: '+2',
            changeType: 'positive',
            icon: 'ri-file-list-3-line'
        },
        {
            label: 'Active Subscriptions',
            value: '8,549',
            change: '+12.5%',
            changeType: 'positive',
            icon: 'ri-user-line'
        },
        {
            label: 'Monthly Revenue',
            value: '$284,750',
            change: '+8.2%',
            changeType: 'positive',
            icon: 'ri-money-dollar-circle-line'
        },
        {
            label: 'Avg. Plan Value',
            value: '$33.30',
            change: '-2.1%',
            changeType: 'negative',
            icon: 'ri-pie-chart-line'
        }
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
                <div key={index} className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className={`w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center`}>
                            <i className={`${stat.icon} text-blue-400 text-xl`}></i>
                        </div>
                        <span className={`text-sm px-2 py-1 rounded-full ${stat.changeType === 'positive'
                                ? 'bg-green-500/10 text-green-400'
                                : 'bg-red-500/10 text-red-400'
                            }`}>
                            {stat.change}
                        </span>
                    </div>

                    <h3 className="text-2xl font-bold text-white mb-1">{stat.value}</h3>
                    <p className="text-gray-400 text-sm">{stat.label}</p>
                </div>
            ))}
        </div>
    );
}
