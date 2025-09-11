
'use client';

export default function WorkInfo() {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
      <h2 className="text-xl font-semibold text-white mb-6">Work Information</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Employee ID
          </label>
          <p className="text-white py-2">#EMP-2024</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Job Title
          </label>
          <p className="text-white py-2">Senior Fitness Trainer</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Department
          </label>
          <p className="text-white py-2">Training & Fitness</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Hire Date
          </label>
          <p className="text-white py-2">January 15, 2019</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Employment Type
          </label>
          <p className="text-white py-2">Full-time</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Salary
          </label>
          <p className="text-white py-2">$65,000 / year</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Work Schedule
          </label>
          <p className="text-white py-2">Monday - Friday, 6:00 AM - 2:00 PM</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Reporting Manager
          </label>
          <p className="text-white py-2">David Wilson</p>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Certifications
          </label>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm border border-blue-500/30">
              NASM-CPT
            </span>
            <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm border border-green-500/30">
              Yoga Alliance RYT-200
            </span>
            <span className="px-3 py-1 bg-purple-500/20 text-purple-400 rounded-full text-sm border border-purple-500/30">
              First Aid/CPR
            </span>
            <span className="px-3 py-1 bg-orange-500/20 text-orange-400 rounded-full text-sm border border-orange-500/30">
              TRX Certification
            </span>
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Specializations
          </label>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 bg-gray-700 text-gray-300 rounded-full text-sm">
              Weight Training
            </span>
            <span className="px-3 py-1 bg-gray-700 text-gray-300 rounded-full text-sm">
              HIIT
            </span>
            <span className="px-3 py-1 bg-gray-700 text-gray-300 rounded-full text-sm">
              Functional Training
            </span>
            <span className="px-3 py-1 bg-gray-700 text-gray-300 rounded-full text-sm">
              Rehabilitation
            </span>
            <span className="px-3 py-1 bg-gray-700 text-gray-300 rounded-full text-sm">
              Nutrition Coaching
            </span>
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-300 mb-4">
            Performance Metrics
          </label>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-400">4.9</div>
                <div className="text-sm text-gray-400">Client Rating</div>
              </div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">98%</div>
                <div className="text-sm text-gray-400">Attendance</div>
              </div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-400">32</div>
                <div className="text-sm text-gray-400">Active Clients</div>
              </div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-400">5.2</div>
                <div className="text-sm text-gray-400">Years Experience</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
