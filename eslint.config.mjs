import { FlatCompat } from '@eslint/eslintrc'
 
const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
})
 
const eslintConfig = [
  ...compat.config({
    extends: ['next/core-web-vitals'],
  }),
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'dist/**',
      'build/**',
      'coverage/**',
      'src/generated/**',
      '**/*.generated.*',
      'public/**',
    ],
  },
  {
    rules: {
      // Code Quality
      'no-console': 'off', // Temporarily disabled for development
      'no-debugger': 'error',
      'prefer-const': 'warn', // Changed from error to warn
      'no-var': 'error',
      
      // React
      'react/no-unescaped-entities': 'off',
      'react/prop-types': 'off',
      'react-hooks/exhaustive-deps': 'off', // Temporarily disabled
      
      // Next.js
      '@next/next/no-img-element': 'off', // Temporarily disabled
      
      // Accessibility
      'jsx-a11y/alt-text': 'off', // Temporarily disabled
    },
  },
  {
    files: ['**/*.test.{js,jsx,ts,tsx}', '**/*.spec.{js,jsx,ts,tsx}'],
    rules: {
      'no-console': 'off',
    },
  },
]
 
export default eslintConfig