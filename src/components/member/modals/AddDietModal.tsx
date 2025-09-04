'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AddDietModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddDietModal({ isOpen, onClose }: AddDietModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    dailyCalories: '',
    protein: '',
    carbs: '',
    fats: '',
    meals: [] as Array<{
      name: string;
      time: string;
      calories: string;
      foods: string[];
    }>
  });

  const dietCategories = [
    'Weight Loss', 'Muscle Gain', 'Keto', 'Vegan', 'Vegetarian', 
    'Mediterranean', 'Paleo', 'Low Carb', 'High Protein', 'Custom'
  ];

  const mealTemplates = [
    { name: 'Breakfast', time: '08:00', calories: '400' },
    { name: 'Mid-Morning Snack', time: '10:30', calories: '200' },
    { name: 'Lunch', time: '13:00', calories: '600' },
    { name: 'Afternoon Snack', time: '16:00', calories: '250' },
    { name: 'Dinner', time: '19:00', calories: '700' },
    { name: 'Evening Snack', time: '21:00', calories: '150' }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Diet plan data:', formData);
    onClose();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const addMeal = () => {
    setFormData(prev => ({
      ...prev,
      meals: [...prev.meals, {
        name: '',
        time: '',
        calories: '',
        foods: []
      }]
    }));
  };

  const addMealFromTemplate = (template: typeof mealTemplates[0]) => {
    setFormData(prev => ({
      ...prev,
      meals: [...prev.meals, {
        name: template.name,
        time: template.time,
        calories: template.calories,
        foods: []
      }]
    }));
  };

  const removeMeal = (index: number) => {
    setFormData(prev => ({
      ...prev,
      meals: prev.meals.filter((_, i) => i !== index)
    }));
  };

  const updateMeal = (index: number, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      meals: prev.meals.map((meal, i) => 
        i === index ? { ...meal, [field]: value } : meal
      )
    }));
  };

  const addFoodToMeal = (mealIndex: number, food: string) => {
    if (!food.trim()) return;
    
    setFormData(prev => ({
      ...prev,
      meals: prev.meals.map((meal, i) => 
        i === mealIndex ? { ...meal, foods: [...meal.foods, food] } : meal
      )
    }));
  };

  const removeFoodFromMeal = (mealIndex: number, foodIndex: number) => {
    setFormData(prev => ({
      ...prev,
      meals: prev.meals.map((meal, i) => 
        i === mealIndex ? { ...meal, foods: meal.foods.filter((_, fi) => fi !== foodIndex) } : meal
      )
    }));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="bg-gray-900 rounded-xl border border-gray-800 p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Create New Diet Plan</h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Diet Plan Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="High Protein Diet"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Category *
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent pr-8"
                    required
                  >
                    <option value="">Select category</option>
                    {dietCategories.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Nutrition Targets */}
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Daily Nutrition Targets</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Calories
                    </label>
                    <input
                      type="number"
                      name="dailyCalories"
                      value={formData.dailyCalories}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="2500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Protein (g)
                    </label>
                    <input
                      type="number"
                      name="protein"
                      value={formData.protein}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="150"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Carbs (g)
                    </label>
                    <input
                      type="number"
                      name="carbs"
                      value={formData.carbs}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Fats (g)
                    </label>
                    <input
                      type="number"
                      name="fats"
                      value={formData.fats}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="80"
                    />
                  </div>
                </div>
              </div>

              {/* Meal Planning */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Meal Planning</h3>
                  <div className="flex space-x-2">
                    <div className="relative">
                      <button
                        type="button"
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                        onClick={() => {
                          const dropdown = document.getElementById('meal-templates');
                          dropdown?.classList.toggle('hidden');
                        }}
                      >
                        <i className="ri-restaurant-line mr-1"></i>
                        Quick Add
                      </button>
                      <div id="meal-templates" className="hidden absolute right-0 top-full mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg z-10 min-w-48">
                        {mealTemplates.map((template, index) => (
                          <button
                            key={index}
                            type="button"
                            onClick={() => {
                              addMealFromTemplate(template);
                              document.getElementById('meal-templates')?.classList.add('hidden');
                            }}
                            className="block w-full text-left px-3 py-2 text-sm text-white hover:bg-gray-700 first:rounded-t-lg last:rounded-b-lg"
                          >
                            {template.name} ({template.time})
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={addMeal}
                      className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors"
                    >
                      <i className="ri-add-line mr-1"></i>
                      Custom Meal
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {formData.meals.map((meal, mealIndex) => (
                    <div key={mealIndex} className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-white font-medium">Meal #{mealIndex + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeMeal(mealIndex)}
                          className="text-red-400 hover:text-red-300 transition-colors"
                        >
                          <i className="ri-delete-bin-line"></i>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <div>
                          <input
                            type="text"
                            placeholder="Meal name"
                            value={meal.name}
                            onChange={(e) => updateMeal(mealIndex, 'name', e.target.value)}
                            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
                          />
                        </div>
                        <div>
                          <input
                            type="time"
                            value={meal.time}
                            onChange={(e) => updateMeal(mealIndex, 'time', e.target.value)}
                            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
                          />
                        </div>
                        <div>
                          <input
                            type="number"
                            placeholder="Calories"
                            value={meal.calories}
                            onChange={(e) => updateMeal(mealIndex, 'calories', e.target.value)}
                            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
                          />
                        </div>
                      </div>

                      {/* Food Items */}
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Food Items
                        </label>
                        <div className="flex flex-wrap gap-2 mb-2">
                          {meal.foods.map((food, foodIndex) => (
                            <span
                              key={foodIndex}
                              className="inline-flex items-center px-2 py-1 bg-blue-600/20 text-blue-300 text-sm rounded border border-blue-600/30"
                            >
                              {food}
                              <button
                                type="button"
                                onClick={() => removeFoodFromMeal(mealIndex, foodIndex)}
                                className="ml-2 text-blue-400 hover:text-blue-300"
                              >
                                <i className="ri-close-line text-xs"></i>
                              </button>
                            </span>
                          ))}
                        </div>
                        <div className="flex space-x-2">
                          <input
                            type="text"
                            placeholder="Add food item..."
                            className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const input = e.target as HTMLInputElement;
                                addFoodToMeal(mealIndex, input.value);
                                input.value = '';
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              const input = (e.target as HTMLElement).previousElementSibling as HTMLInputElement;
                              addFoodToMeal(mealIndex, input.value);
                              input.value = '';
                            }}
                            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {formData.meals.length === 0 && (
                    <div className="text-center py-8 text-gray-400">
                      <i className="ri-restaurant-line text-3xl mb-2"></i>
                      <p>No meals added yet. Use "Quick Add" for templates or "Custom Meal" to create your own.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                  placeholder="Describe your diet plan, goals, or special instructions..."
                  maxLength={500}
                />
                <div className="text-xs text-gray-400 mt-1">
                  {formData.description.length}/500 characters
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                  Create Diet Plan
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}