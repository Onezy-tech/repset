'use client';

interface Achievement {
  id: number;
  title: string;
  description: string;
  icon: string;
  color: string;
  earned: boolean;
  date?: string;
  progress?: number;
  total?: number;
}

export default function Achievements() {
  const achievements: Achievement[] = [
    {
      id: 1,
      title: 'First Workout',
      description: 'Completed your first workout session',
      icon: 'ri-trophy-line',
      color: 'yellow',
      earned: true,
      date: '2024-01-15'
    },
    {
      id: 2,
      title: '7-Day Streak',
      description: 'Worked out for 7 consecutive days',
      icon: 'ri-fire-line',
      color: 'orange',
      earned: true,
      date: '2024-01-22'
    },
    {
      id: 3,
      title: 'Strength Master',
      description: 'Increased bench press by 20kg',
      icon: 'ri-medal-line',
      color: 'red',
      earned: true,
      date: '2024-02-10'
    },
    {
      id: 4,
      title: 'Transformation',
      description: 'Lost 5kg in body weight',
      icon: 'ri-award-line',
      color: 'green',
      earned: true,
      date: '2024-02-28'
    },
    {
      id: 5,
      title: 'Consistency King',
      description: 'Complete 30 workouts',
      icon: 'ri-star-line',
      color: 'purple',
      earned: false,
      progress: 27,
      total: 30
    },
    {
      id: 6,
      title: 'Cardio Champion',
      description: 'Run 100km total distance',
      icon: 'ri-run-line',
      color: 'blue',
      earned: false,
      progress: 78,
      total: 100
    }
  ];

  const earnedAchievements = achievements.filter(a => a.earned);
  const inProgressAchievements = achievements.filter(a => !a.earned);

  return (
    <div className="bg-gray-800/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">Achievements</h2>
          <p className="text-gray-400 text-sm">{earnedAchievements.length} earned • {inProgressAchievements.length} in progress</p>
        </div>
        <div className="text-2xl">🏆</div>
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white mb-3">Earned</h3>
          <div className="space-y-3">
            {earnedAchievements.map((achievement) => (
              <div key={achievement.id} className="bg-gray-900/50 rounded-xl p-4 hover:bg-gray-900/70 transition-all duration-300">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl bg-${achievement.color}-600/20 flex items-center justify-center relative`}>
                    <i className={`${achievement.icon} text-${achievement.color}-500 text-xl`}></i>
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                      <i className="ri-check-line text-white text-xs"></i>
                    </div>
                  </div>
                  
                  <div className="flex-1">
                    <h4 className="text-white font-semibold">{achievement.title}</h4>
                    <p className="text-gray-400 text-sm">{achievement.description}</p>
                    {achievement.date && (
                      <p className="text-gray-500 text-xs mt-1">
                        Earned on {new Date(achievement.date).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-white mb-3">In Progress</h3>
          <div className="space-y-3">
            {inProgressAchievements.map((achievement) => (
              <div key={achievement.id} className="bg-gray-900/30 rounded-xl p-4 hover:bg-gray-900/50 transition-all duration-300 opacity-75">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl bg-gray-700/50 flex items-center justify-center`}>
                    <i className={`${achievement.icon} text-gray-500 text-xl`}></i>
                  </div>
                  
                  <div className="flex-1">
                    <h4 className="text-gray-300 font-semibold">{achievement.title}</h4>
                    <p className="text-gray-500 text-sm">{achievement.description}</p>
                    
                    {achievement.progress && achievement.total && (
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-gray-500">Progress</span>
                          <span className="text-gray-400">{achievement.progress}/{achievement.total}</span>
                        </div>
                        <div className="w-full bg-gray-700/30 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full bg-gradient-to-r from-${achievement.color}-600 to-${achievement.color}-500 transition-all duration-700`}
                            style={{ width: `${(achievement.progress / achievement.total) * 100}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
