"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Ruler, 
  Dumbbell, 
  UtensilsCrossed,
  Plus,
  TrendingUp,
  Target,
  Calendar,
  Clock,
  Play,
  Eye,
  CheckCircle2,
  Circle
} from "lucide-react";
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { 
  ProgressSectionProps, 
  ProgressData, 
  TabType,
  WorkoutRoutine,
  DietPlan,
  MeasurementData
} from "@/types/member/progress";
import { AddMeasurementModal } from "./modals/AddMeasurementModal";
import { AddWorkoutModal } from "./modals/AddWorkoutModal";
import { AddDietModal } from "./modals/AddDietModal";
import { WorkoutRoutineModal } from "./modals/WorkoutRoutineModal";

/**
 * Container and item variants for staggered animations
 */
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.3 }
  }
};

/**
 * Get status badge color for workout routines
 */
const getStatusColor = (status: string) => {
  switch (status) {
    case 'IN_PROGRESS':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'COMPLETED':
      return 'bg-green-500/20 text-green-400 border-green-500/30';
    case 'PENDING':
      return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
};

/**
 * Get category badge color for diet plans
 */
const getCategoryColor = (category: string) => {
  switch (category) {
    case 'MUSCLE_GAIN':
      return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
    case 'WEIGHT_LOSS':
      return 'bg-red-500/20 text-red-400 border-red-500/30';
    case 'MAINTENANCE':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
};

/**
 * Format date for charts
 */
const formatChartDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
};

/**
 * Measurements Tab Component
 */
const MeasurementsTab: React.FC<{ data: ProgressData['measurements'] }> = ({ data }) => (
  <motion.div
    variants={containerVariants}
    initial="hidden"
    animate="visible"
    className="space-y-6"
  >
    {/* Quick Stats Grid */}
    <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
        <div className="flex items-center gap-2 mb-2">
          <Target className="h-4 w-4 text-blue-400" />
          <span className="text-gray-400 text-sm">Current Weight</span>
        </div>
        <p className="text-2xl font-bold text-white">{data.stats.currentWeight} kg</p>
      </div>
      
      <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="h-4 w-4 text-green-400" />
          <span className="text-gray-400 text-sm">Weight Lost</span>
        </div>
        <p className="text-2xl font-bold text-green-400">{data.stats.weightLost} kg</p>
      </div>
      
      <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
        <div className="flex items-center gap-2 mb-2">
          <Target className="h-4 w-4 text-purple-400" />
          <span className="text-gray-400 text-sm">Body Fat %</span>
        </div>
        <p className="text-2xl font-bold text-white">{data.stats.bodyFatPercentage}%</p>
      </div>
      
      <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
        <div className="flex items-center gap-2 mb-2">
          <Target className="h-4 w-4 text-orange-400" />
          <span className="text-gray-400 text-sm">BMR</span>
        </div>
        <p className="text-2xl font-bold text-white">{data.stats.bmr}</p>
      </div>
    </motion.div>

    {/* Charts */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Weight Chart */}
      <motion.div variants={itemVariants} className="bg-gray-800/30 rounded-lg p-6 border border-gray-700">
        <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-blue-400" />
          Weight Progress
        </h4>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="date" 
                tickFormatter={formatChartDate}
                stroke="#9CA3AF"
                fontSize={12}
              />
              <YAxis stroke="#9CA3AF" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#F9FAFB'
                }}
                labelFormatter={(value) => `Date: ${formatChartDate(value as string)}`}
              />
              <Line 
                type="monotone" 
                dataKey="weight" 
                stroke="#3B82F6" 
                strokeWidth={2}
                dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#3B82F6', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Body Fat Chart */}
      <motion.div variants={itemVariants} className="bg-gray-800/30 rounded-lg p-6 border border-gray-700">
        <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Target className="h-5 w-5 text-purple-400" />
          Body Fat Progress
        </h4>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="date" 
                tickFormatter={formatChartDate}
                stroke="#9CA3AF"
                fontSize={12}
              />
              <YAxis stroke="#9CA3AF" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#F9FAFB'
                }}
                labelFormatter={(value) => `Date: ${formatChartDate(value as string)}`}
              />
              <Area 
                type="monotone" 
                dataKey="bodyFat" 
                stroke="#8B5CF6" 
                fill="url(#bodyFatGradient)"
                strokeWidth={2}
              />
              <defs>
                <linearGradient id="bodyFatGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/>
                </linearGradient>
              </defs>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    </div>
  </motion.div>
);

/**
 * Workouts Tab Component
 */
const WorkoutsTab: React.FC<{ workouts: WorkoutRoutine[]; onViewWorkout: (routineId: string) => void }> = ({ workouts, onViewWorkout }) => (
  <motion.div
    variants={containerVariants}
    initial="hidden"
    animate="visible"
    className="space-y-4"
  >
    {workouts.length > 0 ? (
      workouts.map((routine, index) => (
        <motion.div
          key={routine.id}
          variants={itemVariants}
          className="bg-gray-800/30 rounded-lg p-6 border border-gray-700"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h4 className="text-lg font-semibold text-white">{routine.name}</h4>
                <Badge className={cn("text-xs", getStatusColor(routine.status))}>
                  {routine.status.replace('_', ' ')}
                </Badge>
                <Badge variant="outline" className="text-xs border-gray-600 text-gray-300">
                  v{routine.version}
                </Badge>
              </div>
              <p className="text-gray-400 text-sm mb-3">{routine.description}</p>
              
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-gray-300 text-sm">Progress</span>
                  <span className="text-gray-400 text-sm">{routine.completionPercentage}%</span>
                </div>
                <Progress value={routine.completionPercentage} className="h-2" />
              </div>
            </div>
            
            <div className="flex flex-col gap-2 ml-4">
              <div className="text-right text-sm text-gray-400">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{routine.duration} min</span>
                </div>
                <div className="flex items-center gap-1 mt-1">
                  <Calendar className="h-3 w-3" />
                  <span>{new Date(routine.lastModified).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Exercise Tags */}
          <div className="flex flex-wrap gap-2 mb-4">
            {routine.items.slice(0, 4).map((item) => (
              <Badge key={item.id} variant="outline" className="text-xs border-gray-600 text-gray-300">
                {item.exerciseName}
              </Badge>
            ))}
            {routine.items.length > 4 && (
              <Badge variant="outline" className="text-xs border-gray-600 text-gray-300">
                +{routine.items.length - 4} more
              </Badge>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            {routine.status === 'IN_PROGRESS' && (
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  <Play className="h-4 w-4 mr-2" />
                  Continue
                </Button>
              </motion.div>
            )}
            {routine.status === 'PENDING' && (
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button className="bg-green-600 hover:bg-green-700 text-white">
                  <Play className="h-4 w-4 mr-2" />
                  Start
                </Button>
              </motion.div>
            )}
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button 
                variant="outline" 
                onClick={() => onViewWorkout(routine.id)}
                className="border-gray-600 text-gray-300 hover:bg-gray-800"
              >
                <Eye className="h-4 w-4 mr-2" />
                View
              </Button>
            </motion.div>
          </div>
        </motion.div>
      ))
    ) : (
      <motion.div variants={itemVariants} className="text-center py-12">
        <Dumbbell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400 text-lg">No workout routines yet</p>
        <p className="text-gray-500 text-sm">Create your first workout routine to get started</p>
      </motion.div>
    )}
  </motion.div>
);

/**
 * Diet Tab Component
 */
const DietTab: React.FC<{ dietPlans: DietPlan[] }> = ({ dietPlans }) => (
  <motion.div
    variants={containerVariants}
    initial="hidden"
    animate="visible"
    className="space-y-4"
  >
    {dietPlans.length > 0 ? (
      dietPlans.map((plan, index) => (
        <motion.div
          key={plan.id}
          variants={itemVariants}
          className="bg-gray-800/30 rounded-lg p-6 border border-gray-700"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h4 className="text-lg font-semibold text-white">{plan.name}</h4>
                <Badge className={cn("text-xs", getCategoryColor(plan.category))}>
                  {plan.category.replace('_', ' ')}
                </Badge>
              </div>
              
              {/* Calorie Progress */}
              <div className="space-y-2 mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-300 text-sm">Calories Today</span>
                  <span className="text-gray-400 text-sm">
                    {plan.consumedCalories} / {plan.targetCalories} kcal
                  </span>
                </div>
                <Progress 
                  value={(plan.consumedCalories / plan.targetCalories) * 100} 
                  className="h-2" 
                />
              </div>

              {/* Meal Progress */}
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <div className="flex items-center gap-1">
                  <UtensilsCrossed className="h-3 w-3" />
                  <span>{plan.mealsToday} / {plan.totalMeals} meals</span>
                </div>
              </div>
            </div>
          </div>

          {/* Meal Completion Checkboxes */}
          <div className="space-y-2 mb-4">
            <h5 className="text-sm font-medium text-gray-300">Today's Meals</h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {plan.meals.map((meal) => (
                <div key={meal.id} className="flex items-center gap-3 p-2 bg-gray-800/20 rounded border border-gray-700">
                  {meal.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-green-400" />
                  ) : (
                    <Circle className="h-4 w-4 text-gray-400" />
                  )}
                  <div className="flex-1">
                    <span className={cn(
                      "text-sm",
                      meal.completed ? "text-gray-300 line-through" : "text-white"
                    )}>
                      {meal.name}
                    </span>
                    <span className="text-xs text-gray-400 ml-2">
                      {meal.calories} kcal
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      ))
    ) : (
      <motion.div variants={itemVariants} className="text-center py-12">
        <UtensilsCrossed className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400 text-lg">No diet plans yet</p>
        <p className="text-gray-500 text-sm">Create your first diet plan to track your nutrition</p>
      </motion.div>
    )}
  </motion.div>
);

/**
 * Loading state component
 */
const LoadingState = () => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div className="h-8 bg-gray-700 rounded w-48 animate-pulse"></div>
      <div className="h-10 bg-gray-700 rounded w-24 animate-pulse"></div>
    </div>
    
    <div className="h-12 bg-gray-700 rounded animate-pulse"></div>
    
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700 animate-pulse">
          <div className="space-y-2">
            <div className="h-4 bg-gray-700 rounded w-3/4"></div>
            <div className="h-8 bg-gray-700 rounded w-1/2"></div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

/**
 * ProgressSection component with tabbed interface and Recharts
 */
export const ProgressSection: React.FC<ProgressSectionProps> = ({
  data,
  isLoading = false,
  className,
  gymId,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('measurements');
  const [showAddMeasurementModal, setShowAddMeasurementModal] = useState(false);
  const [showAddWorkoutModal, setShowAddWorkoutModal] = useState(false);
  const [showAddDietModal, setShowAddDietModal] = useState(false);
  const [showWorkoutRoutineModal, setShowWorkoutRoutineModal] = useState(false);
  const [selectedRoutineId, setSelectedRoutineId] = useState<string>('');

  // TODO: Add TRPC hook integration when gymId is provided
  // const hookData = gymId ? useMemberProgress(gymId) : { data: undefined, isLoading: false };
  // const progressData = data ?? hookData.data;
  // const loading = isLoading || hookData.isLoading;
  
  const progressData = data;
  const loading = isLoading;

  // Show loading state
  if (loading) {
    return <LoadingState />;
  }

  // Mock data for development (remove when TRPC is integrated)
  const mockData: ProgressData = progressData || {
    measurements: {
      data: [
        { date: '2024-01-01', weight: 75, bodyFat: 18 },
        { date: '2024-01-15', weight: 74.5, bodyFat: 17.5 },
        { date: '2024-02-01', weight: 74, bodyFat: 17 },
        { date: '2024-02-15', weight: 73.5, bodyFat: 16.5 },
        { date: '2024-03-01', weight: 73, bodyFat: 16 },
      ],
      stats: {
        currentWeight: 73,
        weightLost: 2,
        bodyFatPercentage: 16,
        bmr: 1850,
      },
    },
    workouts: [
      {
        id: '1',
        name: 'Push Day - Upper Body',
        status: 'IN_PROGRESS',
        version: '2.1',
        items: [
          {
            id: '1',
            exerciseName: 'Bench Press',
            sets: 4,
            reps: '8-10',
            restSeconds: 120,
            weight: 80,
            completed: true,
            targetMuscles: ['Chest', 'Triceps'],
            difficulty: 'Intermediate',
          },
          {
            id: '2',
            exerciseName: 'Shoulder Press',
            sets: 3,
            reps: '10-12',
            restSeconds: 90,
            weight: 25,
            completed: false,
            targetMuscles: ['Shoulders'],
            difficulty: 'Intermediate',
          },
        ],
        description: 'Upper body push workout focusing on chest, shoulders, and triceps',
        duration: 75,
        category: 'Strength',
        createdBy: 'trainer-1',
        lastModified: '2024-03-01T10:00:00Z',
        completionPercentage: 65,
      },
      {
        id: '2',
        name: 'Cardio HIIT Session',
        status: 'PENDING',
        version: '1.0',
        items: [
          {
            id: '3',
            exerciseName: 'Burpees',
            sets: 4,
            reps: '30 sec',
            restSeconds: 30,
            completed: false,
            targetMuscles: ['Full Body'],
            difficulty: 'Advanced',
          },
        ],
        description: 'High-intensity interval training for cardiovascular fitness',
        duration: 30,
        category: 'Cardio',
        createdBy: 'trainer-2',
        lastModified: '2024-02-28T15:30:00Z',
        completionPercentage: 0,
      },
    ],
    dietPlans: [
      {
        id: '1',
        name: 'Lean Muscle Building',
        category: 'MUSCLE_GAIN',
        targetCalories: 2200,
        consumedCalories: 1650,
        mealsToday: 3,
        totalMeals: 5,
        meals: [
          { id: '1', name: 'Protein Smoothie', completed: true, calories: 350 },
          { id: '2', name: 'Chicken & Rice Bowl', completed: true, calories: 650 },
          { id: '3', name: 'Greek Yogurt & Berries', completed: true, calories: 250 },
          { id: '4', name: 'Salmon & Vegetables', completed: false, calories: 550 },
          { id: '5', name: 'Casein Protein', completed: false, calories: 200 },
        ],
      },
    ],
  };

  const getAddButtonText = () => {
    switch (activeTab) {
      case 'measurements':
        return 'Add Measurement';
      case 'workouts':
        return 'Add Workout';
      case 'diet':
        return 'Add Diet Plan';
      default:
        return 'Add';
    }
  };

  const handleAddButtonClick = () => {
    switch (activeTab) {
      case 'measurements':
        setShowAddMeasurementModal(true);
        break;
      case 'workouts':
        setShowAddWorkoutModal(true);
        break;
      case 'diet':
        setShowAddDietModal(true);
        break;
    }
  };

  const handleViewWorkout = (routineId: string) => {
    setSelectedRoutineId(routineId);
    setShowWorkoutRoutineModal(true);
  };

  return (
    <div className={cn("w-full", className)}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6"
      >
        {/* Header with Title and Dynamic Add Button */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white">Progress Tracking</h3>
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button 
              onClick={handleAddButtonClick}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              {getAddButtonText()}
            </Button>
          </motion.div>
        </div>

        {/* Tab Navigation */}
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabType)}>
          <TabsList className="grid w-full grid-cols-3 bg-gray-800/50 border border-gray-700">
            <TabsTrigger 
              value="measurements" 
              className="flex items-center gap-2 data-[state=active]:bg-red-600 data-[state=active]:text-white"
            >
              <Ruler className="h-4 w-4" />
              Measurements
            </TabsTrigger>
            <TabsTrigger 
              value="workouts"
              className="flex items-center gap-2 data-[state=active]:bg-red-600 data-[state=active]:text-white"
            >
              <Dumbbell className="h-4 w-4" />
              Workouts
            </TabsTrigger>
            <TabsTrigger 
              value="diet"
              className="flex items-center gap-2 data-[state=active]:bg-red-600 data-[state=active]:text-white"
            >
              <UtensilsCrossed className="h-4 w-4" />
              Diet Plans
            </TabsTrigger>
          </TabsList>

          {/* Tab Content with Key-based Transitions */}
          <div className="mt-6">
            <AnimatePresence mode="wait">
              <TabsContent key={activeTab} value="measurements" className="mt-0">
                <MeasurementsTab data={mockData.measurements} />
              </TabsContent>
              
              <TabsContent key={activeTab} value="workouts" className="mt-0">
                <WorkoutsTab workouts={mockData.workouts} onViewWorkout={handleViewWorkout} />
              </TabsContent>
              
              <TabsContent key={activeTab} value="diet" className="mt-0">
                <DietTab dietPlans={mockData.dietPlans} />
              </TabsContent>
            </AnimatePresence>
          </div>
        </Tabs>
      </motion.div>

      {/* Modals */}
      <AddMeasurementModal
        isOpen={showAddMeasurementModal}
        onClose={() => setShowAddMeasurementModal(false)}
      />
      
      <AddWorkoutModal
        isOpen={showAddWorkoutModal}
        onClose={() => setShowAddWorkoutModal(false)}
      />
      
      <AddDietModal
        isOpen={showAddDietModal}
        onClose={() => setShowAddDietModal(false)}
      />
      
      <WorkoutRoutineModal
        isOpen={showWorkoutRoutineModal}
        onClose={() => setShowWorkoutRoutineModal(false)}
        routineId={selectedRoutineId}
      />
    </div>
  );
};

export default ProgressSection;