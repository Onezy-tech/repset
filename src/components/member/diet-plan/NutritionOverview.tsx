
'use client';

export default function NutritionOverview() {
  const nutritionData = [
    { 
      label: 'Calories', 
      current: 1850, 
      target: 2200, 
      unit: 'kcal',
      color: 'from-red-500 to-red-600',
      icon: 'ri-fire-line'
    },
    { 
      label: 'Protein', 
      current: 120, 
      target: 140, 
      unit: 'g',
      color: 'from-blue-500 to-blue-600',
      icon: 'ri-restaurant-2-line'
    },
    { 
      label: 'Carbs', 
      current: 180, 
      target: 220, 
      unit: 'g',
      color: 'from-yellow-500 to-yellow-600',
      icon: 'ri-wheat-line'
    },
    { 
      label: 'Fat', 
      current: 65, 
      target: 75, 
      unit: 'g',
      color: 'from-purple-500 to-purple-600',
      icon: 'ri-drop-line'
    }
  ];

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-green-500/10 transition-all duration-300">
      <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-pie-chart-line text-green-500 hover:rotate-180 transition-transform duration-300"></i>
        Today's Nutrition
      </h3>
      
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {nutritionData.map((item, index) => {
          const percentage = (item.current / item.target) * 100;
          
          return (
            <div 
              key={index}
              className="bg-gray-900/50 rounded-lg p-4 hover:scale-105 hover:bg-gray-900/70 transition-all duration-300 group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-8 h-8 flex items-center justify-center bg-gradient-to-r ${item.color} rounded-lg group-hover:rotate-12 transition-transform duration-300`}>
                  <i className={`${item.icon} text-white text-sm`}></i>
                </div>
                <span className="text-xs text-gray-400">{Math.round(percentage)}%</span>
              </div>
              
              <div className="mb-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold text-white">{item.current}</span>
                  <span className="text-xs text-gray-400">/ {item.target} {item.unit}</span>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">{item.label}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className={`h-2 bg-gradient-to-r ${item.color} rounded-full transition-all duration-500 ease-out`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
