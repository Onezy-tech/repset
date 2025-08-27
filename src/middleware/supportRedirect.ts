import { NextRequest, NextResponse } from "next/server";

export function supportRedirectMiddleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // List of old support URLs that should be redirected
  const supportPaths = [
    '/support',
    '/help',
    '/contact-support',
    '/customer-support',
    '/support-center',
    '/help-center',
  ];

  // Check if the current path is an old support URL
  if (supportPaths.some(path => pathname.startsWith(path))) {
    // Redirect to sign-in page with a message about dashboard access
    const signInUrl = new URL('/sign-in', request.url);
    signInUrl.searchParams.set('redirect_reason', 'support_access');
    signInUrl.searchParams.set('message', 'Please sign in to access support from your dashboard');
    
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

// Helper function to get the appropriate dashboard support URL based on user role
export function getDashboardSupportUrl(userRole: string, gymId?: string): string {
  switch (userRole.toLowerCase()) {
    case 'superadmin':
      return '/superadmin/support';
    case 'admin':
      return gymId ? `/${gymId}/admin/support` : '/admin/support';
    case 'staff':
      return gymId ? `/${gymId}/staff/support` : '/staff/support';
    case 'member':
      return gymId ? `/${gymId}/member/support` : '/member/support';
    default:
      return '/sign-in';
  }
}

// Function to add support navigation to dashboard sidebars
export function getSupportNavigationItem(userRole: string, gymId?: string) {
  const supportUrl = getDashboardSupportUrl(userRole, gymId);
  
  return {
    name: 'Support',
    href: supportUrl,
    icon: 'MessageCircle',
    description: 'Get help and submit support tickets',
    badge: null, // Can be updated with unread message count
  };
}