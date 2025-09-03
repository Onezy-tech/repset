
'use client';

import { useState } from 'react';

interface MealItem {
  id: string;
  name: string;
  calories: number;
  protein: string;
  image: string;
}

interface Meal {
  id: string;
  name: string;
  time: string;
  calories: number;
  icon: string;
  color: string;
  items: MealItem[];
}

export default function MealPlanGrid() {
  const [selectedMeal, setSelectedMeal] = useState<string | null>(null);
  const [completedMeals, setCompletedMeals] = useState(new Set<string>());
  const [expandedMeals, setExpandedMeals] = useState(new Set<string>());

  // Mock data for demonstration
  const meals: Meal[] = [
    {
      id: 'breakfast',
      name: 'Breakfast',
      time: '7:00 AM',
      calories: 450,
      icon: 'ri-sun-line',
      color: 'from-orange-500 to-orange-600',
      items: [
        { id: 'breakfast-item-1', name: 'Greek Yogurt Bowl', calories: 280, protein: '20g', image: 'https://readdy.ai/api/search-image?query=healthy%20greek%20yogurt%20bowl%20with%20berries%20and%20granola%20on%20wooden%20table%20clean%20background&width=300&height=200&seq=1&orientation=landscape' },
        { id: 'breakfast-item-2', name: 'Green Smoothie', calories: 170, protein: '8g', image: 'https://readdy.ai/api/search-image?query=green%20smoothie%20with%20spinach%20banana%20protein%20powder%20in%20glass%20clean%20background&width=300&height=200&seq=2&orientation=landscape' }
      ]
    },
    {
      id: 'lunch',
      name: 'Lunch',
      time: '12:30 PM',
      calories: 620,
      icon: 'ri-sun-cloudy-line',
      color: 'from-blue-500 to-blue-600',
      items: [
        { id: 'lunch-item-1', name: 'Grilled Chicken Salad', calories: 380, protein: '35g', image: 'https://readdy.ai/api/search-image?query=grilled%20chicken%20caesar%20salad%20with%20mixed%20greens%20on%20white%20plate%20clean%20background&width=300&height=200&seq=3&orientation=landscape' },
        { id: 'lunch-item-2', name: 'Quinoa Bowl', calories: 240, protein: '12g', image: 'https://readdy.ai/api/search-image?query=quinoa%20bowl%20with%20vegetables%20avocado%20healthy%20meal%20clean%20background&width=300&height=200&seq=4&orientation=landscape' }
      ]
    },
    {
      id: 'snack',
      name: 'Snack',
      time: '3:30 PM',
      calories: 200,
      icon: 'ri-heart-pulse-line',
      color: 'from-green-500 to-green-600',
      items: [
        { id: 'snack-item-1', name: 'Protein Shake', calories: 150, protein: '25g', image: 'https://readdy.ai/api/search-image?query=chocolate%20protein%20shake%20in%20shaker%20bottle%20with%20powder%20clean%20background&width=300&height=200&seq=5&orientation=landscape' },
        { id: 'snack-item-2', name: 'Mixed Nuts', calories: 50, protein: '3g', image: 'https://readdy.ai/api/search-image?query=mixed%20nuts%20almonds%20walnuts%20in%20small%20bowl%20healthy%20snack%20clean%20background&width=300&height=200&seq=6&orientation=landscape' }
      ]
    },
    {
      id: 'dinner',
      name: 'Dinner',
      time: '7:00 PM',
      calories: 580,
      icon: 'ri-moon-line',
      color: 'from-purple-500 to-purple-600',
      items: [
        { id: 'dinner-item-1', name: 'Salmon & Vegetables', calories: 420, protein: '38g', image: 'https://readdy.ai/api/search-image?query=grilled%20salmon%20with%20roasted%20vegetables%20on%20plate%20healthy%20dinner%20clean%20background&width=300&height=200&seq=7&orientation=landscape' },
        { id: 'dinner-item-2', name: 'Brown Rice', calories: 160, protein: '5g', image: 'https://readdy.ai/api/search-image?query=brown%20rice%20in%20white%20bowl%20healthy%20side%20dish%20clean%20background&width=300&height=200&seq=8&orientation=landscape' }
      ]
    }
  ];

  const toggleMealComplete = (itemId: string) => {
    setCompletedMeals(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-green-500/10 transition-all duration-300">
      <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-calendar-check-line text-green-500 hover:rotate-12 transition-transform duration-300"></i>
        Today's Meal Plan
      </h3>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {meals.map((meal) => (
          <div key={meal.id} className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-10 h-10 flex items-center justify-center bg-gradient-to-r ${meal.color} rounded-lg hover:rotate-12 transition-transform duration-300`}>
                <i className={`${meal.icon} text-white text-lg`}></i>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-white">{meal.name}</h4>
                <div className="flex items-center gap-4 text-sm text-gray-400">
                  <span>{meal.time}</span>
                  <span>{meal.calories} kcal</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              {meal.items.map((item) => {
                const isCompleted = completedMeals.has(item.id);
                
                return (
                  <div 
                    key={item.id}
                    className={`bg-gray-900/50 rounded-lg p-4 hover:bg-gray-900/70 hover:scale-[1.02] transition-all duration-300 border ${isCompleted ? 'border-green-500/50' : 'border-gray-700/50'}`}
                  >
                    <div className="flex items-center gap-4">
                      <img 
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 rounded-lg object-cover object-top"
                      />
                      
                      <div className="flex-1">
                        <h5 className={`font-medium ${isCompleted ? 'text-green-400 line-through' : 'text-white'}`}>
                          {item.name}
                        </h5>
                        <div className="flex items-center gap-4 text-sm text-gray-400 mt-1">
                          <span>{item.calories} kcal</span>
                          <span>{item.protein} protein</span>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => toggleMealComplete(item.id)}
                        className={`w-8 h-8 flex items-center justify-center rounded-full border-2 transition-all duration-300 hover:scale-110 ${
                          isCompleted 
                            ? 'bg-green-500 border-green-500 text-white' 
                            : 'border-gray-600 text-gray-400 hover:border-green-500 hover:text-green-500'
                        }`}
                      >
                        {isCompleted ? (
                          <i className="ri-check-line text-sm"></i>
                        ) : (
                          <i className="ri-add-line text-sm hover:rotate-90 transition-transform duration-300"></i>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
