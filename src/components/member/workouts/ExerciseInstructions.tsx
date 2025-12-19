'use client';

import { motion } from 'framer-motion';

interface Exercise {
  instructions: string[];
  tips: string[];
  sets: string;
  reps: string;
  restTime: string;
  tempo: string;
}

interface ExerciseInstructionsProps {
  exercise: Exercise;
}

export default function ExerciseInstructions({ exercise }: ExerciseInstructionsProps) {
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
    hidden: { opacity: 0, x: -20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.5 }
    }
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Instructions */}
        <div className="lg:col-span-2">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <h3 className="text-white font-bold text-xl mb-6 flex items-center gap-2">
              <i className="ri-list-check-line text-red-400"></i>
              Step-by-Step Instructions
            </h3>
            
            <div className="space-y-4">
              {exercise.instructions.map((instruction, index) => (
                <motion.div
                  key={index}
                  variants={itemVariants}
                  className="flex items-start gap-4 p-4 bg-gray-800/30 rounded-lg hover:bg-gray-800/50 transition-all duration-300 group"
                >
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    className="w-8 h-8 bg-red-600/20 border border-red-600/30 rounded-full flex items-center justify-center flex-shrink-0 group-hover:bg-red-600/30 transition-colors duration-300"
                  >
                    <span className="text-red-400 font-bold text-sm">{index + 1}</span>
                  </motion.div>
                  <p className="text-gray-300 leading-relaxed group-hover:text-white transition-colors duration-300">
                    {instruction}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Pro Tips */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="mt-8"
            >
              <h4 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                <i className="ri-lightbulb-line text-yellow-400"></i>
                Pro Tips
              </h4>
              <div className="space-y-3">
                {exercise.tips.map((tip, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.9 + index * 0.1 }}
                    className="flex items-start gap-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg"
                  >
                    <i className="ri-star-line text-yellow-400 flex-shrink-0 mt-0.5"></i>
                    <p className="text-yellow-100 text-sm leading-relaxed">
                      {tip}
                    </p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Exercise Parameters */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <h3 className="text-white font-bold text-xl mb-6 flex items-center gap-2">
              <i className="ri-settings-3-line text-blue-400"></i>
              Parameters
            </h3>
            
            <div className="space-y-4">
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="p-4 bg-gradient-to-r from-blue-600/10 to-blue-800/10 border border-blue-600/20 rounded-lg"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-blue-400 font-medium flex items-center gap-2">
                    <i className="ri-repeat-line"></i>
                    Sets
                  </span>
                  <span className="text-white font-bold">{exercise.sets}</span>
                </div>
                <div className="text-gray-400 text-sm">Recommended number of sets</div>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                className="p-4 bg-gradient-to-r from-green-600/10 to-green-800/10 border border-green-600/20 rounded-lg"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-green-400 font-medium flex items-center gap-2">
                    <i className="ri-hashtag"></i>
                    Reps
                  </span>
                  <span className="text-white font-bold">{exercise.reps}</span>
                </div>
                <div className="text-gray-400 text-sm">Repetitions per set</div>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                className="p-4 bg-gradient-to-r from-orange-600/10 to-orange-800/10 border border-orange-600/20 rounded-lg"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-orange-400 font-medium flex items-center gap-2">
                    <i className="ri-timer-line"></i>
                    Rest
                  </span>
                  <span className="text-white font-bold">{exercise.restTime}</span>
                </div>
                <div className="text-gray-400 text-sm">Rest between sets</div>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                className="p-4 bg-gradient-to-r from-purple-600/10 to-purple-800/10 border border-purple-600/20 rounded-lg"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-purple-400 font-medium flex items-center gap-2">
                    <i className="ri-speed-line"></i>
                    Tempo
                  </span>
                  <span className="text-white font-bold">{exercise.tempo}</span>
                </div>
                <div className="text-gray-400 text-sm">Eccentric-Pause-Concentric-Pause</div>
              </motion.div>
            </div>

            {/* Safety Warning */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 }}
              className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg"
            >
              <div className="flex items-start gap-3">
                <i className="ri-error-warning-line text-red-400 flex-shrink-0 mt-0.5"></i>
                <div>
                  <h4 className="text-red-400 font-semibold mb-1">Safety First</h4>
                  <p className="text-red-100 text-sm leading-relaxed">
                    Always warm up before exercising and use proper form. Stop immediately if you feel pain or discomfort.
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
