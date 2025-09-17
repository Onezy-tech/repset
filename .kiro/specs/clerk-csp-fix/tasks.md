# Implementation Plan

- [x] 1. Update CSP configuration in Next.js config




  - Modify the `script-src` directive in `next.config.mjs` to include `https://clerk.repset.onezy.in`
  - Update other relevant CSP directives (`connect-src`, `img-src`, `frame-src`) to include the custom Clerk domain
  - Ensure the CSP header maintains proper formatting and syntax
  - _Requirements: 1.1, 1.3, 2.2_

- [x] 2. Update CSP configuration tests





  - Modify existing CSP tests in `src/lib/csp/__tests__/csp-config.test.ts` to verify the new Clerk domain is included
  - Add test cases to ensure the custom domain appears in all relevant CSP directives
  - Verify that existing CSP rules are preserved and no security regressions are introduced
  - _Requirements: 2.1, 2.2, 3.3_

- [x] 3. Validate CSP header generation





  - Create a test to verify the complete CSP header includes the new domain
  - Ensure the CSP header syntax is valid and properly formatted
  - Test that the header generation function works correctly with the updated configuration
  - _Requirements: 1.1, 2.2, 3.1_