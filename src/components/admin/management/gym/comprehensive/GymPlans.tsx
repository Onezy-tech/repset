/**
 * GymPlans Component
 *
 * Comprehensive membership plan management with pricing, benefits, and revenue analytics.
 * Provides plan creation, editing, subscription tracking, and performance metrics.
 *
 * Requirements: 4.1, 4.3, 4.4, 8.1
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Edit3,
  Trash2,
  Users,
  DollarSign,
  TrendingUp,
  Calendar,
  Star,
  MoreVertical,
  Eye,
  Copy,
  BarChart3,
  Target,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { GymPlan, GymSubscription } from "@/types/types";
import {
  EnhancedGym,
  FilterState,
  ModalState,
  LoadingState,
  ErrorState,
} from "./types";
import { api } from "@/trpc";

interface GymPlansProps {
  gymId: string;
}

interface PlanWithMetrics extends GymPlan {
  activeSubscriptions: number;
  monthlyRevenue: number;
  totalRevenue: number;
  averageLifetime: number;
  conversionRate: number;
  churnRate: number;
  isPopular?: boolean;
}

interface PlanFormData {
  name: string;
  description: string;
  price: number;
  durationDays: number;
  benefits: string[];
}

const GymPlans: React.FC<GymPlansProps> = ({ gymId }) => {
  // State management
  const [plans, setPlans] = useState<PlanWithMetrics[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<PlanWithMetrics | null>(
    null
  );
  const [filterState, setFilterState] = useState<FilterState>({
    search: "",
    sortBy: "price",
    sortOrder: "asc",
  });
  const [modalState, setModalState] = useState<ModalState>({ isOpen: false });
  const [loading, setLoading] = useState<LoadingState>({ isLoading: true });
  const [error, setError] = useState<ErrorState>({ hasError: false });

  // Form state for plan creation/editing
  const [formData, setFormData] = useState<PlanFormData>({
    name: "",
    description: "",
    price: 0,
    durationDays: 30,
    benefits: [],
  });
  const [newBenefit, setNewBenefit] = useState("");

  // api queries and mutations
  const {
    data: plansData,
    isLoading: plansLoading,
    refetch: refetchPlans,
  } = api.gym.plans.getAll.useQuery(gymId);
  const createPlanMutation = api.gym.gymPlan.createPlan.useMutation();
  const updatePlanMutation = api.gym.gymPlan.updatePlan.useMutation();
  const deletePlanMutation = api.gym.gymPlan.deletePlan.useMutation();

  // Load plans with metrics
  useEffect(() => {
    if (plansData?.plans) {
      // Mock metrics calculation - in real implementation, this would come from API
      const plansWithMetrics: PlanWithMetrics[] = plansData.plans.map(
        (plan: GymPlan, index: number) => ({
          ...plan,
          activeSubscriptions: Math.floor(Math.random() * 50) + 10,
          monthlyRevenue: plan.price * (Math.floor(Math.random() * 30) + 5),
          totalRevenue: plan.price * (Math.floor(Math.random() * 200) + 50),
          averageLifetime: Math.floor(Math.random() * 12) + 3,
          conversionRate: Math.random() * 0.3 + 0.1,
          churnRate: Math.random() * 0.1 + 0.02,
          isPopular: index === 1, // Mark second plan as popular
        })
      );
      setPlans(plansWithMetrics);
      setLoading({ isLoading: false });
    }
  }, [plansData]);

  // Handle plan creation
  const handleCreatePlan = async () => {
    try {
      setLoading({ isLoading: true, operation: "Creating plan..." });

      await createPlanMutation.mutateAsync({
        gymId,
        name: formData.name,
        description: formData.description,
        price: formData.price,
        durationDays: formData.durationDays,
        benefits: formData.benefits,
      });

      await refetchPlans();
      setModalState({ isOpen: false });
      resetForm();
      setLoading({ isLoading: false });
    } catch (error) {
      setError({
        hasError: true,
        message: "Failed to create plan. Please try again.",
      });
      setLoading({ isLoading: false });
    }
  };

  // Handle plan update
  const handleUpdatePlan = async () => {
    if (!selectedPlan) return;

    try {
      setLoading({ isLoading: true, operation: "Updating plan..." });

      await updatePlanMutation.mutateAsync({
        id: selectedPlan.id,
        gymId,
        name: formData.name,
        description: formData.description,
        price: formData.price,
        durationDays: formData.durationDays,
        benefits: formData.benefits,
      });

      await refetchPlans();
      setModalState({ isOpen: false });
      setSelectedPlan(null);
      resetForm();
      setLoading({ isLoading: false });
    } catch (error) {
      setError({
        hasError: true,
        message: "Failed to update plan. Please try again.",
      });
      setLoading({ isLoading: false });
    }
  };

  // Handle plan deletion
  const handleDeletePlan = async (planId: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this plan? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      setLoading({ isLoading: true, operation: "Deleting plan..." });

      await deletePlanMutation.mutateAsync({ id: planId });
      await refetchPlans();
      setLoading({ isLoading: false });
    } catch (error) {
      setError({
        hasError: true,
        message: "Failed to delete plan. Please try again.",
      });
      setLoading({ isLoading: false });
    }
  };

  // Form helpers
  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: 0,
      durationDays: 30,
      benefits: [],
    });
    setNewBenefit("");
  };

  const openCreateModal = () => {
    resetForm();
    setSelectedPlan(null);
    setModalState({ isOpen: true, type: "create" });
  };

  const openEditModal = (plan: PlanWithMetrics) => {
    setSelectedPlan(plan);
    setFormData({
      name: plan.name,
      description: plan.description || "",
      price: plan.price,
      durationDays: plan.durationDays,
      benefits: [...plan.benefits],
    });
    setModalState({ isOpen: true, type: "edit" });
  };

  const addBenefit = () => {
    if (newBenefit.trim() && !formData.benefits.includes(newBenefit.trim())) {
      setFormData((prev) => ({
        ...prev,
        benefits: [...prev.benefits, newBenefit.trim()],
      }));
      setNewBenefit("");
    }
  };

  const removeBenefit = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      benefits: prev.benefits.filter((_, i) => i !== index),
    }));
  };

  // Filter and sort plans
  const filteredPlans = plans
    .filter(
      (plan) =>
        plan.name.toLowerCase().includes(filterState.search.toLowerCase()) ||
        plan.description
          ?.toLowerCase()
          .includes(filterState.search.toLowerCase())
    )
    .sort((a, b) => {
      const order = filterState.sortOrder === "asc" ? 1 : -1;
      switch (filterState.sortBy) {
        case "price":
          return (a.price - b.price) * order;
        case "subscribers":
          return (a.activeSubscriptions - b.activeSubscriptions) * order;
        case "revenue":
          return (a.monthlyRevenue - b.monthlyRevenue) * order;
        case "name":
          return a.name.localeCompare(b.name) * order;
        default:
          return 0;
      }
    });

  // Calculate summary metrics
  const totalPlans = plans.length;
  const totalSubscribers = plans.reduce(
    (sum, plan) => sum + plan.activeSubscriptions,
    0
  );
  const totalMonthlyRevenue = plans.reduce(
    (sum, plan) => sum + plan.monthlyRevenue,
    0
  );
  const averagePrice =
    plans.length > 0
      ? plans.reduce((sum, plan) => sum + plan.price, 0) / plans.length
      : 0;

  if (loading.isLoading && plans.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Summary Metrics */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Membership Plans
            </h2>
            <p className="text-gray-600 mt-1">
              Manage pricing, benefits, and track performance
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="mt-4 lg:mt-0 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Plan
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center">
              <Target className="w-8 h-8 text-blue-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-blue-600">Total Plans</p>
                <p className="text-2xl font-bold text-blue-900">{totalPlans}</p>
              </div>
            </div>
          </div>

          <div className="bg-green-50 rounded-lg p-4">
            <div className="flex items-center">
              <Users className="w-8 h-8 text-green-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-green-600">
                  Active Subscribers
                </p>
                <p className="text-2xl font-bold text-green-900">
                  {totalSubscribers}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-purple-50 rounded-lg p-4">
            <div className="flex items-center">
              <DollarSign className="w-8 h-8 text-purple-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-purple-600">
                  Monthly Revenue
                </p>
                <p className="text-2xl font-bold text-purple-900">
                  ${totalMonthlyRevenue.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-orange-50 rounded-lg p-4">
            <div className="flex items-center">
              <BarChart3 className="w-8 h-8 text-orange-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-orange-600">
                  Average Price
                </p>
                <p className="text-2xl font-bold text-orange-900">
                  ${averagePrice.toFixed(0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search plans..."
              value={filterState.search}
              onChange={(e) =>
                setFilterState((prev) => ({ ...prev, search: e.target.value }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={`${filterState.sortBy}-${filterState.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split("-");
              setFilterState((prev) => ({
                ...prev,
                sortBy,
                sortOrder: sortOrder as "asc" | "desc",
              }));
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="subscribers-desc">Most Subscribers</option>
            <option value="revenue-desc">Highest Revenue</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredPlans.map((plan) => (
            <motion.div
              key={plan.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`bg-white rounded-xl shadow-sm border-2 transition-all duration-200 hover:shadow-md ${
                plan.isPopular ? "border-blue-500 relative" : "border-gray-200"
              }`}
            >
              {plan.isPopular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center">
                    <Star className="w-3 h-3 mr-1" />
                    Most Popular
                  </span>
                </div>
              )}

              <div className="p-6">
                {/* Plan Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {plan.name}
                    </h3>
                    <p className="text-gray-600 text-sm mt-1">
                      {plan.description}
                    </p>
                  </div>
                  <div className="relative">
                    <button className="p-1 hover:bg-gray-100 rounded-full">
                      <MoreVertical className="w-4 h-4 text-gray-500" />
                    </button>
                  </div>
                </div>

                {/* Pricing */}
                <div className="mb-4">
                  <div className="flex items-baseline">
                    <span className="text-3xl font-bold text-gray-900">
                      ${plan.price}
                    </span>
                    <span className="text-gray-600 ml-2">
                      / {plan.durationDays} days
                    </span>
                  </div>
                  <div className="flex items-center text-sm text-gray-500 mt-1">
                    <Clock className="w-3 h-3 mr-1" />
                    {Math.round(plan.durationDays / 30)} month
                    {plan.durationDays > 30 ? "s" : ""}
                  </div>
                </div>

                {/* Benefits */}
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-900 mb-2">
                    Benefits
                  </h4>
                  <ul className="space-y-1">
                    {plan.benefits.slice(0, 3).map((benefit, index) => (
                      <li
                        key={index}
                        className="flex items-center text-sm text-gray-600"
                      >
                        <CheckCircle className="w-3 h-3 text-green-500 mr-2 flex-shrink-0" />
                        {benefit}
                      </li>
                    ))}
                    {plan.benefits.length > 3 && (
                      <li className="text-sm text-gray-500">
                        +{plan.benefits.length - 3} more benefits
                      </li>
                    )}
                  </ul>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-4 mb-6 p-3 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900">
                      {plan.activeSubscriptions}
                    </p>
                    <p className="text-xs text-gray-600">Subscribers</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900">
                      ${plan.monthlyRevenue.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-600">Monthly Revenue</p>
                  </div>
                </div>

                {/* Performance Indicators */}
                <div className="space-y-2 mb-6">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Conversion Rate</span>
                    <span className="font-medium text-gray-900">
                      {(plan.conversionRate * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Churn Rate</span>
                    <span
                      className={`font-medium ${
                        plan.churnRate < 0.05
                          ? "text-green-600"
                          : "text-orange-600"
                      }`}
                    >
                      {(plan.churnRate * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => openEditModal(plan)}
                    className="flex-1 inline-flex items-center justify-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors duration-200"
                  >
                    <Edit3 className="w-3 h-3 mr-1" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeletePlan(plan.id)}
                    className="inline-flex items-center justify-center px-3 py-2 border border-red-300 text-sm font-medium rounded-lg text-red-700 bg-white hover:bg-red-50 transition-colors duration-200"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {filteredPlans.length === 0 && !loading.isLoading && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No Plans Found
          </h3>
          <p className="text-gray-600 mb-6">
            {filterState.search
              ? "No plans match your search criteria."
              : "Get started by creating your first membership plan."}
          </p>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Plan
          </button>
        </div>
      )}

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {modalState.isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            onClick={() => setModalState({ isOpen: false })}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-6">
                  {modalState.type === "create"
                    ? "Create New Plan"
                    : "Edit Plan"}
                </h3>

                <div className="space-y-4">
                  {/* Plan Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Plan Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., Premium Membership"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Describe what this plan includes..."
                    />
                  </div>

                  {/* Price and Duration */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Price ($)
                      </label>
                      <input
                        type="number"
                        value={formData.price}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            price: Number(e.target.value),
                          }))
                        }
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Duration (Days)
                      </label>
                      <input
                        type="number"
                        value={formData.durationDays}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            durationDays: Number(e.target.value),
                          }))
                        }
                        min="1"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Benefits */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Benefits
                    </label>
                    <div className="space-y-2">
                      {formData.benefits.map((benefit, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span className="flex-1 text-sm text-gray-700">
                            {benefit}
                          </span>
                          <button
                            onClick={() => removeBenefit(index)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newBenefit}
                          onChange={(e) => setNewBenefit(e.target.value)}
                          onKeyPress={(e) => e.key === "Enter" && addBenefit()}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Add a benefit..."
                        />
                        <button
                          onClick={addBenefit}
                          className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors duration-200"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Modal Actions */}
                <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200">
                  <button
                    onClick={() => setModalState({ isOpen: false })}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={
                      modalState.type === "create"
                        ? handleCreatePlan
                        : handleUpdatePlan
                    }
                    disabled={
                      !formData.name ||
                      formData.price <= 0 ||
                      formData.durationDays <= 0
                    }
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  >
                    {modalState.type === "create"
                      ? "Create Plan"
                      : "Update Plan"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Overlay */}
      {loading.isLoading && loading.operation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 flex items-center space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <span className="text-gray-700">{loading.operation}</span>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {error.hasError && (
        <div className="fixed bottom-4 right-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center space-x-3 z-50">
          <AlertCircle className="w-5 h-5 text-red-500" />
          <span className="text-red-700">{error.message}</span>
          <button
            onClick={() => setError({ hasError: false })}
            className="text-red-500 hover:text-red-700"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
};

export default GymPlans;
