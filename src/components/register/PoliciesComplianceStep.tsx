'use client';

import { motion } from 'framer-motion';

interface PoliciesComplianceStepProps {
  data: {
    termsAccepted: boolean;
  };
  onChange: (data: any) => void;
  errors: { [key: string]: string };
}

export default function PoliciesComplianceStep({ data, onChange, errors }: PoliciesComplianceStepProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="space-y-8"
    >
      <div className="text-center mb-8">
        <h2 className="text-3xl font-black text-white mb-2">Terms & Conditions</h2>
        <p className="text-gray-400">Review and accept our partnership terms</p>
      </div>

      {/* Terms and Conditions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className={`bg-gray-800/30 border rounded-xl p-6 ${
          errors.terms ? 'border-red-500/50' : 'border-gray-700/50'
        }`}
      >
        <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
          <i className="ri-file-text-line text-blue-400"></i>
          Terms & Conditions
        </h3>
        
        <div className="bg-gray-900/50 rounded-lg p-4 max-h-64 overflow-y-auto mb-4">
          <div className="prose prose-sm prose-invert">
            <h4 className="text-white font-bold mb-3">Repset Gym Partner Agreement</h4>
            
            <div className="space-y-4 text-gray-300 text-sm">
              <div>
                <h5 className="text-white font-medium mb-2">1. Partnership Terms</h5>
                <p>By registering your gym on the Repset platform, you agree to become an official Repset partner. This partnership includes access to our member management system, booking platform, and payment processing services.</p>
              </div>
              
              <div>
                <h5 className="text-white font-medium mb-2">2. Commission Structure</h5>
                <p>Repset charges a 5% commission on all bookings and membership fees processed through our platform. This fee covers payment processing, platform maintenance, and customer support.</p>
              </div>
              
              <div>
                <h5 className="text-white font-medium mb-2">3. Data Privacy</h5>
                <p>We are committed to protecting your members' privacy. All data is encrypted and stored securely. We will never share member information with third parties without explicit consent.</p>
              </div>
              
              <div>
                <h5 className="text-white font-medium mb-2">4. Quality Standards</h5>
                <p>Partner gyms must maintain high standards of cleanliness, safety, and customer service. Regular quality audits may be conducted to ensure compliance.</p>
              </div>
              
              <div>
                <h5 className="text-white font-medium mb-2">5. Termination</h5>
                <p>Either party may terminate this agreement with 30 days written notice. Upon termination, all data will be made available for export for 90 days.</p>
              </div>
              
              <div>
                <h5 className="text-white font-medium mb-2">6. Support & Training</h5>
                <p>Repset provides comprehensive onboarding, training materials, and ongoing customer support to ensure your success on our platform.</p>
              </div>
            </div>
          </div>
        </div>
        
        <motion.label
          whileHover={{ scale: 1.01 }}
          className={`flex items-start gap-3 cursor-pointer p-4 rounded-lg border transition-all duration-200 ${
            data.termsAccepted 
              ? 'bg-green-500/10 border-green-500/30' 
              : errors.terms
                ? 'bg-red-500/10 border-red-500/30'
                : 'bg-gray-900/30 border-gray-700/50 hover:border-green-500/30'
          }`}
        >
          <div className="relative">
            <input
              type="checkbox"
              checked={data.termsAccepted}
              onChange={(e) => onChange({ termsAccepted: e.target.checked })}
              className="sr-only"
            />
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all duration-200 ${
              data.termsAccepted 
                ? 'bg-green-500 border-green-500' 
                : 'border-gray-600 bg-gray-800'
            }`}>
              {data.termsAccepted && (
                <motion.i
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="ri-check-line text-white text-sm"
                />
              )}
            </div>
          </div>
          <div className="flex-1">
            <span className={`font-medium ${data.termsAccepted ? 'text-green-400' : 'text-white'}`}>
              I accept the Terms & Conditions and Privacy Policy *
            </span>
            <p className="text-gray-400 text-sm mt-1">
              By checking this box, you agree to the partnership terms and commit to maintaining quality standards.
            </p>
          </div>
        </motion.label>
        
        {errors.terms && (
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-red-400 text-sm mt-3 flex items-center gap-2"
          >
            <i className="ri-error-warning-line"></i>
            {errors.terms}
          </motion.p>
        )}
      </motion.div>



      {/* Privacy & Security Notice */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-6"
      >
        <h3 className="text-blue-400 font-bold mb-3 flex items-center gap-2">
          <i className="ri-shield-check-line"></i>
          Privacy & Security
        </h3>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <i className="ri-lock-line text-blue-400 text-sm mt-1 flex-shrink-0"></i>
            <div>
              <span className="text-white font-medium text-sm">End-to-End Encryption</span>
              <p className="text-gray-300 text-xs">All data is encrypted both in transit and at rest using industry-standard protocols.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <i className="ri-shield-user-line text-blue-400 text-sm mt-1 flex-shrink-0"></i>
            <div>
              <span className="text-white font-medium text-sm">GDPR Compliant</span>
              <p className="text-gray-300 text-xs">We follow strict data protection regulations and give you full control over your data.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <i className="ri-eye-off-line text-blue-400 text-sm mt-1 flex-shrink-0"></i>
            <div>
              <span className="text-white font-medium text-sm">Private by Default</span>
              <p className="text-gray-300 text-xs">Your business data is never sold or shared with third parties for marketing purposes.</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Contact Information */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-6"
      >
        <h3 className="text-white font-bold mb-3 flex items-center gap-2">
          <i className="ri-customer-service-line text-green-400"></i>
          Need Help?
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          If you have questions about our terms, privacy policy, or need assistance with registration, our support team is here to help.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <a 
            href="mailto:support@repset.com" 
            className="flex items-center gap-2 text-green-400 hover:text-green-300 transition-colors"
          >
            <i className="ri-mail-line"></i>
            <span className="text-sm">support@repset.com</span>
          </a>
          <a 
            href="tel:+1-555-0123" 
            className="flex items-center gap-2 text-green-400 hover:text-green-300 transition-colors"
          >
            <i className="ri-phone-line"></i>
            <span className="text-sm">+1 (555) 012-3456</span>
          </a>
          <a 
            href="#" 
            className="flex items-center gap-2 text-green-400 hover:text-green-300 transition-colors"
          >
            <i className="ri-chat-3-line"></i>
            <span className="text-sm">Live Chat</span>
          </a>
        </div>
      </motion.div>
    </motion.div>
  );
}