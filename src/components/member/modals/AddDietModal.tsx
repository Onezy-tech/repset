"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, UtensilsCrossed, Target, Plus, Trash2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AddDietModalProps } from "@/types/member/progress";

interface DietFormData {
  name: string;
  category: 'MUSCLE_GAIN' | 'WEIGHT_LOSS' | 'MAINTENANCE' | '';
  targetCalories: string;
  description: string;
  meals: Array<{
    id: string;
    name: string;
    calories: string;
    time: string;
  }>;
  nutritionTargets: {
    protein: string;
    carbs: string;
    fats: string;
  };
}

const dietCategories = [
  { value: 'MUSCLE_GAIN', label: 'Muscle Gain', description: 'High protein, caloric surplus' },
  { value: 'WEIGHT_LOSS', label: 'Weight Loss', description: 'Caloric deficit, balanced macros' },
  { value: 'MAINTENANCE', label: 'Maintenance', description: 'Balanced nutrition, maintain weight' },
];

const mealTemplates = [
  { name: 'Protein Smoothie', calories: 350 },
  { name: 'Chicken & Rice Bowl', calories: 650 },
  { name: 'Greek Yogurt & Berries', calories: 250 },
  { name: 'Salmon & Vegetables', calories: 550 },
  { name: 'Oatmeal with Nuts', calories: 400 },
  { name: 'Tuna Salad', calories: 300 },
];

export const AddDietModal: React.FC<AddDietModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [formData, setFormData] = useState<DietFormData>({
    name: '',
    category: '',
    targetCalories: '',
    description: '',
    meals: [
      { id: '1', name: '', calories: '', time: '08:00' },
      { id: '2', name: '', calories: '', time: '12:00' },
      { id: '3', name: '', calories: '', time: '18:00' },
    ],
    nutritionTargets: {
      protein: '',
      carbs: '',
      fats: '',
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement TRPC mutation for adding diet plan
    console.log('Adding diet plan:', formData);
    onClose();
    // Reset form
    setFormData({
      name: '',
      category: '',
      targetCalories: '',
      description: '',
      meals: [
        { id: '1', name: '', calories: '', time: '08:00' },
        { id: '2', name: '', calories: '', time: '12:00' },
        { id: '3', name: '', calories: '', time: '18:00' },
      ],
      nutritionTargets: {
        protein: '',
        carbs: '',
        fats: '',
      },
    });
  };

  const addMeal = () => {
    setFormData({
      ...formData,
      meals: [
        ...formData.meals,
        { id: Date.now().toString(), name: '', calories: '', time: '15:00' }
      ]
    });
  };

  const removeMeal = (id: string) => {
    setFormData({
      ...formData,
      meals: formData.meals.filter(meal => meal.id !== id)
    });
  };

  const updateMeal = (id: string, field: string, value: string) => {
    setFormData({
      ...formData,
      meals: formData.meals.map(meal =>
        meal.id === id ? { ...meal, [field]: value } : meal
      )
    });
  };

  const addQuickMeal = (template: typeof mealTemplates[0], mealId: string) => {
    updateMeal(mealId, 'name', template.name);
    updateMeal(mealId, 'calories', template.calories.toString());
  };

  const selectedCategory = dietCategories.find(cat => cat.value === formData.category);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <UtensilsCrossed className="h-5 w-5 text-red-400" />
                  <h3 className="text-lg font-semibold text-white">Create Diet Plan</h3>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-gray-300">Diet Plan Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                      placeholder="e.g., Lean Muscle Building"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-gray-300">Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ...formData, category: value as any })}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-700">
                        {dietCategories.map((category) => (
                          <SelectItem key={category.value} value={category.value} className="text-white hover:bg-gray-700">
                            {category.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {selectedCategory && (
                      <p className="text-gray-400 text-sm">{selectedCategory.description}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="targetCalories" className="text-gray-300 flex items-center gap-1">
                      <Target className="h-4 w-4" />
                      Target Calories
                    </Label>
                    <Input
                      id="targetCalories"
                      type="number"
                      value={formData.targetCalories}
                      onChange={(e) => setFormData({ ...formData, targetCalories: e.target.value })}
                      className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                      placeholder="2200"
                      required
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-gray-300">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                    placeholder="Describe your diet plan goals and approach..."
                    rows={3}
                  />
                </div>

                {/* Nutrition Targets */}
                <div className="space-y-4">
                  <Label className="text-gray-300">Nutrition Targets (grams)</Label>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="protein" className="text-gray-300 text-sm">Protein</Label>
                      <Input
                        id="protein"
                        type="number"
                        value={formData.nutritionTargets.protein}
                        onChange={(e) => setFormData({
                          ...formData,
                          nutritionTargets: { ...formData.nutritionTargets, protein: e.target.value }
                        })}
                        className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                        placeholder="150"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="carbs" className="text-gray-300 text-sm">Carbs</Label>
                      <Input
                        id="carbs"
                        type="number"
                        value={formData.nutritionTargets.carbs}
                        onChange={(e) => setFormData({
                          ...formData,
                          nutritionTargets: { ...formData.nutritionTargets, carbs: e.target.value }
                        })}
                        className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                        placeholder="200"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="fats" className="text-gray-300 text-sm">Fats</Label>
                      <Input
                        id="fats"
                        type="number"
                        value={formData.nutritionTargets.fats}
                        onChange={(e) => setFormData({
                          ...formData,
                          nutritionTargets: { ...formData.nutritionTargets, fats: e.target.value }
                        })}
                        className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                        placeholder="70"
                      />
                    </div>
                  </div>
                </div>

                {/* Meals */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-gray-300">Meal Planning</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addMeal}
                      className="border-gray-600 text-gray-300 hover:bg-gray-800"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Meal
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {formData.meals.map((meal, index) => (
                      <div key={meal.id} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-gray-400" />
                            <span className="text-gray-300 font-medium">Meal {index + 1}</span>
                          </div>
                          {formData.meals.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeMeal(meal.id)}
                              className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                          <div className="md:col-span-2">
                            <Input
                              value={meal.name}
                              onChange={(e) => updateMeal(meal.id, 'name', e.target.value)}
                              className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                              placeholder="Meal name"
                              required
                            />
                          </div>
                          <Input
                            type="number"
                            value={meal.calories}
                            onChange={(e) => updateMeal(meal.id, 'calories', e.target.value)}
                            className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                            placeholder="Calories"
                            required
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                          <Input
                            type="time"
                            value={meal.time}
                            onChange={(e) => updateMeal(meal.id, 'time', e.target.value)}
                            className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                          />
                        </div>

                        {/* Quick Templates */}
                        <div className="space-y-2">
                          <Label className="text-gray-300 text-sm">Quick Templates</Label>
                          <div className="flex flex-wrap gap-2">
                            {mealTemplates.map((template) => (
                              <Badge
                                key={template.name}
                                variant="outline"
                                className="cursor-pointer border-gray-600 text-gray-300 hover:bg-gray-800"
                                onClick={() => addQuickMeal(template, meal.id)}
                              >
                                {template.name} ({template.calories} cal)
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                  >
                    Cancel
                  </Button>
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="flex-1">
                    <Button
                      type="submit"
                      className="w-full bg-red-600 hover:bg-red-700 text-white"
                      disabled={!formData.name || !formData.category || !formData.targetCalories}
                    >
                      Create Diet Plan
                    </Button>
                  </motion.div>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};