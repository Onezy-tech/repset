'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';

interface MeasurementGoal {
  id: string;
  type: string;
  target: number;
  current: number;
  deadline: Date;
  status: 'on-track' | 'ahead' | 'behind' | 'achieved';
  description: string;
  unit: string;
  title: string;
  progress: number;
  color: string;
  icon: string;
}

interface AdjustGoalsModalProps {
  isOpen: boolean;
  onClose: () => void;
  goals: MeasurementGoal[];
  onUpdateGoal: (goalId: string, updates: Partial<MeasurementGoal>) => void;
  onDeleteGoal: (goalId: string) => void;
}

const AdjustGoalsModal: React.FC<AdjustGoalsModalProps> = ({ 
  isOpen, 
  onClose, 
  goals, 
  onUpdateGoal, 
  onDeleteGoal 
}) => {
  const [editingGoals, setEditingGoals] = useState<Record<string, Partial<MeasurementGoal>>>({});
  const [errors, setErrors] = useState<Record<string, Record<string, string>>>({});

  const handleInputChange = (goalId: string, field: keyof MeasurementGoal, value: any) => {
    setEditingGoals(prev => ({
      ...prev,
      [goalId]: {
        ...prev[goalId],
        [field]: value,
      }
    }));

    // Clear error when user starts typing
    if (errors[goalId]?.[field]) {
      setErrors(prev => ({
        ...prev,
        [goalId]: {
          ...prev[goalId],
          [field]: '',
        }
      }));
    }
  };

  const validateGoal = (goalId: string, updates: Partial<MeasurementGoal>): Record<string, string> => {
    const errors: Record<string, string> = {};
    
    if (updates.target !== undefined) {
      if (updates.target <= 0) {
        errors.target = 'Target must be greater than 0';
      }
    }
    
    if (updates.deadline !== undefined) {
      if (updates.deadline <= new Date()) {
        errors.deadline = 'Deadline must be in the future';
      }
    }
    
    return errors;
  };

  const handleSaveGoal = (goalId: string) => {
    const updates = editingGoals[goalId];
    if (!updates) return;

    const validationErrors = validateGoal(goalId, updates);
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(prev => ({
        ...prev,
        [goalId]: validationErrors,
      }));
      return;
    }

    onUpdateGoal(goalId, updates);
    
    // Remove from editing state
    setEditingGoals(prev => {
      const newState = { ...prev };
      delete newState[goalId];
      return newState;
    });

    // Clear errors
    setErrors(prev => {
      const newState = { ...prev };
      delete newState[goalId];
      return newState;
    });
  };

  const handleDeleteGoal = (goalId: string) => {
    if (confirm('Are you sure you want to delete this goal? This action cannot be undone.')) {
      onDeleteGoal(goalId);
      
      // Clean up editing state
      setEditingGoals(prev => {
        const newState = { ...prev };
        delete newState[goalId];
        return newState;
      });
      
      setErrors(prev => {
        const newState = { ...prev };
        delete newState[goalId];
        return newState;
      });
    }
  };

  const handleClose = () => {
    setEditingGoals({});
    setErrors({});
    onClose();
  };

  const getGoalValue = (goal: MeasurementGoal, field: keyof MeasurementGoal) => {
    return editingGoals[goal.id]?.[field] ?? goal[field];
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto bg-gray-900 border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <i className="ri-settings-line text-white text-sm"></i>
            </div>
            Adjust Goals
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {goals.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <i className="ri-target-line text-4xl mb-3 block"></i>
              <p className="font-medium mb-1">No goals to adjust</p>
              <p className="text-sm">Set some goals first to manage them here</p>
            </div>
          ) : (
            goals.map((goal) => {
              const isEditing = !!editingGoals[goal.id];
              const goalErrors = errors[goal.id] || {};
              
              return (
                <div key={goal.id} className="bg-gray-800/50 rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 flex items-center justify-center bg-gradient-to-r ${goal.color} rounded-lg`}>
                        <i className={`${goal.icon} text-white text-sm`}></i>
                      </div>
                      <div>
                        <h4 className="font-medium text-white">{goal.title}</h4>
                        <p className="text-sm text-gray-400">Current: {goal.current.toFixed(1)} {goal.unit}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {isEditing ? (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingGoals(prev => {
                                const newState = { ...prev };
                                delete newState[goal.id];
                                return newState;
                              });
                              setErrors(prev => {
                                const newState = { ...prev };
                                delete newState[goal.id];
                                return newState;
                              });
                            }}
                            className="border-gray-600 text-gray-300 hover:bg-gray-700"
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleSaveGoal(goal.id)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            Save
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingGoals(prev => ({ ...prev, [goal.id]: {} }))}
                            className="border-gray-600 text-gray-300 hover:bg-gray-700"
                          >
                            <i className="ri-edit-line mr-2"></i>
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteGoal(goal.id)}
                            className="border-red-600 text-red-400 hover:bg-red-600/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-700">
                      {/* Target Value */}
                      <div className="space-y-2">
                        <Label>Target Value ({goal.unit})</Label>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          value={getGoalValue(goal, 'target') as number}
                          onChange={(e) => handleInputChange(goal.id, 'target', parseFloat(e.target.value) || 0)}
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                        {goalErrors.target && (
                          <p className="text-red-400 text-sm">{goalErrors.target}</p>
                        )}
                      </div>

                      {/* Deadline */}
                      <div className="space-y-2">
                        <Label>Deadline</Label>
                        <Input
                          type="date"
                          value={getGoalValue(goal, 'deadline') ? format(getGoalValue(goal, 'deadline') as Date, 'yyyy-MM-dd') : ''}
                          min={format(new Date(), 'yyyy-MM-dd')}
                          onChange={(e) => handleInputChange(goal.id, 'deadline', e.target.value ? new Date(e.target.value) : new Date())}
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                        {goalErrors.deadline && (
                          <p className="text-red-400 text-sm">{goalErrors.deadline}</p>
                        )}
                      </div>

                      {/* Description */}
                      <div className="space-y-2 md:col-span-2">
                        <Label>Description</Label>
                        <Input
                          value={getGoalValue(goal, 'description') as string}
                          onChange={(e) => handleInputChange(goal.id, 'description', e.target.value)}
                          className="bg-gray-700 border-gray-600 text-white"
                          placeholder="Goal description..."
                        />
                      </div>
                    </div>
                  )}

                  {!isEditing && (
                    <div className="flex items-center justify-between text-sm text-gray-400">
                      <span>Target: {goal.target.toFixed(1)} {goal.unit}</span>
                      <span>Due: {format(goal.deadline, "MMM dd, yyyy")}</span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        goal.status === 'achieved' ? 'bg-green-600/20 text-green-400' :
                        goal.status === 'behind' ? 'bg-red-600/20 text-red-400' :
                        goal.status === 'ahead' ? 'bg-green-600/20 text-green-400' :
                        'bg-blue-600/20 text-blue-400'
                      }`}>
                        {goal.status === 'on-track' ? 'On Track' : 
                         goal.status === 'achieved' ? 'Achieved' :
                         goal.status === 'ahead' ? 'Ahead' :
                         goal.status === 'behind' ? 'Behind' : goal.status}
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="flex justify-end pt-4 border-t border-gray-700">
          <Button
            onClick={handleClose}
            className="bg-gray-700 hover:bg-gray-600 text-white"
          >
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdjustGoalsModal;
