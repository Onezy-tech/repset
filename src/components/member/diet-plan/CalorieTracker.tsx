
'use client';

export default function CalorieTracker() {
  const calorieData = {
    consumed: 1850,
    target: 2200,
    burned: 420,
    remaining: 770
  };

  const percentage = (calorieData.consumed / calorieData.target) * 100;

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-red-500/10 transition-all duration-300">
      <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-fire-line text-red-500 hover:rotate-12 transition-transform duration-300"></i>
        Calorie Tracker
      </h3>
      
      <div className="relative mb-6">
        <div className="w-32 h-32 mx-auto relative">
          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 36 36">
            <path
              d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="#374151"
              strokeWidth="2"
            />
            <path
              d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="url(#gradient-red)"
              strokeWidth="3"
              strokeDasharray={`${percentage}, 100`}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
            <defs>
              <linearGradient id="gradient-red" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#dc2626" />
              </linearGradient>
            </defs>
          </svg>
          
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-white">{calorieData.consumed}</span>
            <span className="text-xs text-gray-400">of {calorieData.target}</span>
          </div>
        </div>
      </div>
      
      <div className="space-y-4">
        <div className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg hover:bg-gray-900/70 transition-all duration-300">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center bg-green-500 rounded-full">
              <i className="ri-restaurant-line text-white text-xs"></i>
            </div>
            <span className="text-sm text-gray-300">Consumed</span>
          </div>
          <span className="text-sm font-medium text-white">{calorieData.consumed} kcal</span>
        </div>
        
        <div className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg hover:bg-gray-900/70 transition-all duration-300">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center bg-blue-500 rounded-full">
              <i className="ri-fire-line text-white text-xs"></i>
            </div>
            <span className="text-sm text-gray-300">Burned</span>
          </div>
          <span className="text-sm font-medium text-white">{calorieData.burned} kcal</span>
        </div>
        
        <div className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg hover:bg-gray-900/70 transition-all duration-300">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center bg-purple-500 rounded-full">
              <i className="ri-target-line text-white text-xs"></i>
            </div>
            <span className="text-sm text-gray-300">Remaining</span>
          </div>
          <span className="text-sm font-medium text-white">{calorieData.remaining} kcal</span>
        </div>
      </div>
    </div>
  );
}
