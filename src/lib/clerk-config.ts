import { dark } from "@clerk/themes";

export const clerkAppearance = {
  baseTheme: dark,
  variables: {
    colorPrimary: "#b4322c",
    colorBackground: "#111827", // gray-900
    colorInputBackground: "#1f2937", // gray-800
    colorText: "#f9fafb", // gray-50
    colorTextSecondary: "#d1d5db", // gray-300
    colorNeutral: "#6b7280", // gray-500
    colorDanger: "#dc2626", // red-600
    colorSuccess: "#16a34a", // green-600
    colorWarning: "#d97706", // amber-600
    borderRadius: "0.5rem",
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: "14px",
    fontWeight: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  elements: {
    // Card styling - matches your dark theme
    card: "bg-gray-900 border border-gray-700 shadow-2xl rounded-lg",
    headerTitle: "text-white font-semibold text-xl",
    headerSubtitle: "text-gray-300 text-sm",
    
    // Form elements with Repset styling
    formButtonPrimary: 
      "bg-[#b4322c] hover:bg-[#9d2b25] text-white font-medium transition-all duration-200 rounded-lg h-11 shadow-lg hover:shadow-xl",
    formFieldInput: 
      "bg-gray-800 border border-gray-600 text-white placeholder:text-gray-400 rounded-lg h-11 px-4 focus:ring-2 focus:ring-[#b4322c]/50 focus:border-[#b4322c] transition-all duration-200",
    formFieldLabel: "text-gray-200 font-medium text-sm mb-2",
    formFieldErrorText: "text-red-400 text-sm mt-1",
    formFieldSuccessText: "text-green-400 text-sm mt-1",
    formFieldHintText: "text-gray-400 text-xs mt-1",
    
    // Social buttons matching the theme
    socialButtonsBlockButton: 
      "bg-gray-800 hover:bg-gray-700 border border-gray-600 text-white rounded-lg h-11 transition-all duration-200 shadow-sm hover:shadow-md",
    socialButtonsBlockButtonText: "text-white font-medium",
    
    // Links and actions
    footerActionLink: "text-[#b4322c] hover:text-[#9d2b25] font-medium transition-colors duration-200 underline-offset-4 hover:underline",
    formButtonReset: "text-[#b4322c] hover:text-[#9d2b25] font-medium transition-colors duration-200",
    
    // Dividers
    dividerLine: "bg-gray-700",
    dividerText: "text-gray-400 text-sm px-4",
    
    // Alerts and errors
    alert: "bg-red-900/20 border border-red-700/30 text-red-300 rounded-lg p-3",
    alertClerkError: "bg-red-900/20 border border-red-700/30 text-red-300 rounded-lg p-3",
    
    // User button - enhanced styling to match your header
    userButton: "transform-none",
    userButtonTrigger: "focus:outline-none focus:ring-2 focus:ring-[#b4322c] focus:ring-offset-2 focus:ring-offset-gray-900 transform-none rounded-full",
    userButtonAvatarBox: "w-10 h-10 rounded-full border-2 border-gray-600 hover:border-[#b4322c] transition-colors duration-200 transform-none",
    userButtonPopover: "z-[9999] relative",
    userButtonPopoverCard: "bg-gray-900 border border-gray-700 shadow-2xl rounded-lg min-w-[240px] max-w-[280px] transform-none backdrop-blur-sm",
    
    // User button menu items
    userButtonPopoverActionButton: "text-gray-300 hover:text-white hover:bg-gray-800 transition-all duration-200 px-4 py-3 text-sm w-full text-left rounded-md mx-2 my-1 flex items-center gap-3",
    userButtonPopoverActionButtonText: "text-gray-300 hover:text-white text-sm font-medium",
    userButtonPopoverActionButtonIcon: "w-4 h-4 text-gray-400",
    
    // User info section in dropdown
    userButtonPopoverUserPreview: "px-4 py-3 border-b border-gray-700",
    userButtonPopoverUserPreviewMainIdentifier: "text-white font-semibold text-base",
    userButtonPopoverUserPreviewSecondaryIdentifier: "text-gray-400 text-sm",
    
    // Footer with "Secured by Clerk"
    userButtonPopoverFooter: "bg-gray-800/50 border-t border-gray-700 px-4 py-3 mt-2 rounded-b-lg",
    
    // Modal styling
    modalBackdrop: "bg-black/80 backdrop-blur-sm",
    modalContent: "bg-gray-900 border border-gray-700 rounded-lg shadow-2xl",
    
    // OTP and verification
    otpCodeFieldInput: "bg-gray-800 border border-gray-600 text-white font-mono text-center rounded-lg h-12 w-12 text-lg focus:ring-2 focus:ring-[#b4322c]/50 focus:border-[#b4322c]",
    
    // Password field
    formFieldInputShowPasswordButton: "text-gray-400 hover:text-white transition-colors duration-200 p-2",
    
    // Loading states
    spinner: "text-[#b4322c]",
    
    // Identity preview
    identityPreviewText: "text-white",
    identityPreviewEditButton: "text-[#b4322c] hover:text-[#9d2b25] font-medium",
    
    // Additional styling for better integration
    formHeaderTitle: "text-white font-bold text-2xl text-center mb-2",
    formHeaderSubtitle: "text-gray-300 text-center mb-6",
    
    // Sign in/up specific
    signIn: {
      start: {
        headerTitle: "Welcome to Repset",
        headerSubtitle: "Sign in to your gym management account"
      }
    },
    signUp: {
      start: {
        headerTitle: "Join Repset",
        headerSubtitle: "Create your gym management account"
      }
    }
  },
  layout: {
    socialButtonsPlacement: "bottom" as const,
    socialButtonsVariant: "blockButton" as const,
    showOptionalFields: true,
  },
};

export const clerkSignInAppearance = {
  ...clerkAppearance,
  elements: {
    ...clerkAppearance.elements,
    // Custom styling for sign-in modal/page
    card: "bg-gray-900/95 backdrop-blur-xl border border-gray-700 shadow-2xl rounded-xl",
    headerTitle: "text-white font-bold text-2xl text-center mb-2",
    headerSubtitle: "text-gray-300 text-center mb-6",
    
    // Enhanced form styling for sign-in
    formButtonPrimary: 
      "bg-[#b4322c] hover:bg-[#9d2b25] text-white font-semibold transition-all duration-200 rounded-lg h-12 shadow-lg hover:shadow-xl transform hover:scale-[1.02]",
    
    // Repset branding integration
    logoBox: "mb-6",
    logoImage: "mx-auto",
  },
};

export const clerkSignUpAppearance = {
  ...clerkAppearance,
  elements: {
    ...clerkAppearance.elements,
    // Custom styling for sign-up modal/page
    card: "bg-gray-900/95 backdrop-blur-xl border border-gray-700 shadow-2xl rounded-xl",
    headerTitle: "text-white font-bold text-2xl text-center mb-2",
    headerSubtitle: "text-gray-300 text-center mb-6",
    
    // Enhanced form styling for sign-up
    formButtonPrimary: 
      "bg-[#b4322c] hover:bg-[#9d2b25] text-white font-semibold transition-all duration-200 rounded-lg h-12 shadow-lg hover:shadow-xl transform hover:scale-[1.02]",
    
    // Repset branding integration
    logoBox: "mb-6",
    logoImage: "mx-auto",
  },
};