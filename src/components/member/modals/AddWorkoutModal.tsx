"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Dumbbell, Clock, Target, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AddWorkoutModalProps } from "@/types/member/progress";

interface WorkoutFormData {
  title: string;
  type: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | '';
  duration: string;
  description: string;
  targetMuscles: string[];
  exercises: Array<{
    id: string;
    name: string;
    sets: string;
    reps: string;
    rest: string;
  }>;
}

const workoutTypes = [
  'Strength Training',
  'Cardio',
  'HIIT',
  'Flexibility',
  'Powerlifting',
  'Bodybuilding',
  'Functional',
];

const muscleGroups = [
  'Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Glutes', 'Calves'
];

export const AddWorkoutModal: React.FC<AddWorkoutModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [formData, setFormData] = useState<WorkoutFormData>({
    title: '',
    type: '',
    difficulty: '',
    duration: '',
    description: '',
    targetMuscles: [],
    exercises: [{ id: '1', name: '', sets: '', reps: '', rest: '' }],
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement TRPC mutation for adding workout
    console.log('Adding workout:', formData);
    onClose();
    // Reset form
    setFormData({
      title: '',
      type: '',
      difficulty: '',
      duration: '',
      description: '',
      targetMuscles: [],
      exercises: [{ id: '1', name: '', sets: '', reps: '', rest: '' }],
    });
  };

  const addExercise = () => {
    setFormData({
      ...formData,
      exercises: [
        ...formData.exercises,
        { id: Date.now().toString(), name: '', sets: '', reps: '', rest: '' }
      ]
    });
  };

  const removeExercise = (id: string) => {
    setFormData({
      ...formData,
      exercises: formData.exercises.filter(ex => ex.id !== id)
    });
  };

  const updateExercise = (id: string, field: string, value: string) => {
    setFormData({
      ...formData,
      exercises: formData.exercises.map(ex =>
        ex.id === id ? { ...ex, [field]: value } : ex
      )
    });
  };

  const toggleMuscleGroup = (muscle: string) => {
    setFormData({
      ...formData,
      targetMuscles: formData.targetMuscles.includes(muscle)
        ? formData.targetMuscles.filter(m => m !== muscle)
        : [...formData.targetMuscles, muscle]
    });
  };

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
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Dumbbell className="h-5 w-5 text-red-400" />
                  <h3 className="text-lg font-semibold text-white">Create Workout Routine</h3>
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
                    <Label htmlFor="title" className="text-gray-300">Workout Title</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                      placeholder="e.g., Push Day - Upper Body"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-gray-300">Workout Type</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(value) => setFormData({ ...formData, type: value })}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-700">
                        {workoutTypes.map((type) => (
                          <SelectItem key={type} value={type} className="text-white hover:bg-gray-700">
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-gray-300">Difficulty</Label>
                    <Select
                      value={formData.difficulty}
                      onValueChange={(value) => setFormData({ ...formData, difficulty: value as any })}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500">
                        <SelectValue placeholder="Select difficulty" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-700">
                        <SelectItem value="Beginner" className="text-white hover:bg-gray-700">Beginner</SelectItem>
                        <SelectItem value="Intermediate" className="text-white hover:bg-gray-700">Intermediate</SelectItem>
                        <SelectItem value="Advanced" className="text-white hover:bg-gray-700">Advanced</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="duration" className="text-gray-300 flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      Duration (minutes)
                    </Label>
                    <Input
                      id="duration"
                      type="number"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                      placeholder="60"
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
                    placeholder="Describe your workout routine..."
                    rows={3}
                  />
                </div>

                {/* Target Muscle Groups */}
                <div className="space-y-2">
                  <Label className="text-gray-300 flex items-center gap-1">
                    <Target className="h-4 w-4" />
                    Target Muscle Groups
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {muscleGroups.map((muscle) => (
                      <Badge
                        key={muscle}
                        variant={formData.targetMuscles.includes(muscle) ? "default" : "outline"}
                        className={`cursor-pointer transition-colors ${
                          formData.targetMuscles.includes(muscle)
                            ? "bg-red-600 text-white hover:bg-red-700"
                            : "border-gray-600 text-gray-300 hover:bg-gray-800"
                        }`}
                        onClick={() => toggleMuscleGroup(muscle)}
                      >
                        {muscle}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Exercises */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-gray-300">Exercises</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addExercise}
                      className="border-gray-600 text-gray-300 hover:bg-gray-800"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Exercise
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {formData.exercises.map((exercise, index) => (
                      <div key={exercise.id} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-gray-300 font-medium">Exercise {index + 1}</span>
                          {formData.exercises.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeExercise(exercise.id)}
                              className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div className="md:col-span-2">
                            <Input
                              value={exercise.name}
                              onChange={(e) => updateExercise(exercise.id, 'name', e.target.value)}
                              className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                              placeholder="Exercise name"
                              required
                            />
                          </div>
                          <Input
                            value={exercise.sets}
                            onChange={(e) => updateExercise(exercise.id, 'sets', e.target.value)}
                            className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                            placeholder="Sets"
                            required
                          />
                          <Input
                            value={exercise.reps}
                            onChange={(e) => updateExercise(exercise.id, 'reps', e.target.value)}
                            className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                            placeholder="Reps"
                            required
                          />
                        </div>

                        <div className="mt-3">
                          <Input
                            value={exercise.rest}
                            onChange={(e) => updateExercise(exercise.id, 'rest', e.target.value)}
                            className="bg-gray-800 border-gray-700 text-white focus:ring-2 focus:ring-red-500"
                            placeholder="Rest time (seconds)"
                          />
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
                      disabled={!formData.title || !formData.type || !formData.difficulty}
                    >
                      Create Workout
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