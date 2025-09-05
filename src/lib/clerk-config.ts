import { dark } from "@clerk/themes";

export const clerkAppearance = {
  baseTheme: dark,
  variables: {
    colorPrimary: "#b4322c",
    colorBackground: "#1a1a1a",
    colorInputBackground: "#2c2c2c",
    colorText: "#f4f4f4",
    colorTextSecondary: "#a1a1aa",
    colorNeutral: "#71717a",
    colorDanger: "#ef4444",
    colorSuccess: "#84cc16",
    colorWarning: "#f59e0b",
    borderRadius: "0.5rem",
    fontFamily: "Inter, sans-serif",
    fontSize: "14px",
    fontWeight: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  elements: {
    // Card styling
    card: "bg-card border-border shadow-2xl",
    headerTitle: "text-foreground font-heading",
    headerSubtitle: "text-muted-foreground font-body",
    
    // Form elements
    formButtonPrimary: 
      "bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-colors duration-200 rounded-lg h-10",
    formFieldInput: 
      "bg-input border-border text-foreground placeholder:text-muted-foreground font-body rounded-lg h-10 focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all duration-200",
    formFieldLabel: "text-foreground font-medium",
    formFieldErrorText: "text-destructive text-sm",
    formFieldSuccessText: "text-success text-sm",
    formFieldHintText: "text-muted-foreground text-xs",
    
    // Social buttons
    socialButtonsBlockButton: 
      "bg-muted hover:bg-muted/80 border-border text-foreground font-body rounded-lg h-10 transition-colors duration-200",
    socialButtonsBlockButtonText: "font-body",
    
    // Links and actions
    footerActionLink: "text-primary hover:text-primary/80 font-medium transition-colors duration-200",
    formButtonReset: "text-primary hover:text-primary/80 font-body",
    
    // Dividers
    dividerLine: "bg-border",
    dividerText: "text-muted-foreground font-body text-sm",
    
    // Alerts and errors
    alert: "bg-destructive/10 border-destructive/20 text-destructive rounded-lg",
    alertClerkError: "text-destructive bg-destructive/10 border-destructive/20 rounded-lg",
    
    // User button specific
    userButtonAvatarBox: "w-8 h-8 rounded-full",
    userButtonPopoverCard: "bg-popover border-border shadow-lg rounded-lg",
    userButtonPopoverActionButton: "text-foreground hover:bg-accent hover:text-accent-foreground transition-colors duration-200",
    
    // Modal
    modalBackdrop: "bg-black/80",
    modalContent: "bg-card border-border rounded-lg shadow-2xl",
    
    // OTP and verification
    otpCodeFieldInput: "bg-input border-border text-foreground font-mono text-center rounded-lg",
    
    // Password field
    formFieldInputShowPasswordButton: "text-muted-foreground hover:text-foreground transition-colors duration-200",
    
    // Loading states
    spinner: "text-primary",
    
    // Identity preview
    identityPreviewText: "text-foreground font-body",
    identityPreviewEditButton: "text-primary hover:text-primary/80",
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
    card: "bg-transparent shadow-none border-none",
    headerTitle: "hidden",
    headerSubtitle: "hidden",
  },
};

export const clerkSignUpAppearance = {
  ...clerkAppearance,
  elements: {
    ...clerkAppearance.elements,
    card: "bg-transparent shadow-none border-none",
    headerTitle: "hidden",
    headerSubtitle: "hidden",
  },
};