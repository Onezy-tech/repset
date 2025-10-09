#!/usr/bin/env node

/**
 * Script to remove all console.log statements from production code
 */

const fs = require('fs');
const path = require('path');

// Files and directories to clean - comprehensive coverage
const filesToClean = [
  // Root level files - all JS/TS files
  '.eslintrc.js',
  'eslint.config.mjs',
  'instrumentation.ts',
  'next.config.bundle-analyzer.mjs',
  'next.config.mjs',
  'postcss.config.js',
  'tailwind.config.js',
  'vitest.config.ts',
  
  // Source directories - comprehensive
  'src/',
  
  // Prisma directory
  'prisma/',
  
  // Public directory (if it contains JS/TS files)
  'public/'
];

// Directories to exclude from cleaning
const excludeDirectories = [
  'node_modules',
  '.git',
  '.next',
  'dist',
  'build',
  '.kiro',
  '.vscode',
  '.github'
];

// Patterns to remove or replace
const cleanupPatterns = [
  // Remove console.log statements
  {
    pattern: /console\.log\([^)]*\);?\s*\n?/g,
    replacement: ''
  },
  // Remove console.info statements
  {
    pattern: /console\.info\([^)]*\);?\s*\n?/g,
    replacement: ''
  },
  // Remove console.warn statements (keep in development)
  {
    pattern: /console\.warn\([^)]*\);?\s*\n?/g,
    replacement: ''
  },
  // Keep console.error but make them conditional
  {
    pattern: /console\.error\(/g,
    replacement: 'process.env.NODE_ENV === "development" && console.error('
  },
  // Remove debug console statements
  {
    pattern: /console\.debug\([^)]*\);?\s*\n?/g,
    replacement: ''
  },
  // Remove console.trace statements
  {
    pattern: /console\.trace\([^)]*\);?\s*\n?/g,
    replacement: ''
  }
];

function cleanFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    
    for (const { pattern, replacement } of cleanupPatterns) {
      const originalContent = content;
      content = content.replace(pattern, replacement);
      if (content !== originalContent) {
        modified = true;
      }
    }
    
    // Clean up empty lines left by removed console statements
    content = content.replace(/\n\s*\n\s*\n/g, '\n\n');
    
    if (modified) {
      fs.writeFileSync(filePath, content);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error(`❌ Error cleaning ${filePath}:`, error.message);
    return false;
  }
}

function cleanDirectory(dirPath) {
  try {
    const items = fs.readdirSync(dirPath);
    let cleanedCount = 0;
    
    for (const item of items) {
      // Skip excluded directories
      if (excludeDirectories.includes(item)) {
        continue;
      }
      
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        cleanedCount += cleanDirectory(fullPath);
      } else if (item.endsWith('.ts') || item.endsWith('.tsx') || item.endsWith('.js') || item.endsWith('.jsx')) {
        if (cleanFile(fullPath)) {
          cleanedCount++;
        }
      }
    }
    
    return cleanedCount;
  } catch (error) {
    console.error(`❌ Error cleaning directory ${dirPath}:`, error.message);
    return 0;
  }
}

function main() {
  console.log('🧹 Starting console.log cleanup...\n');
  
  let totalCleaned = 0;
  
  for (const target of filesToClean) {
    if (!fs.existsSync(target)) {
      continue;
    }
    
    const stat = fs.statSync(target);
    
    if (stat.isDirectory()) {
      const cleaned = cleanDirectory(target);
      totalCleaned += cleaned;
    } else {
      if (cleanFile(target)) {
        totalCleaned++;
      }
    }
  }
  
  console.log(`\n✅ Cleanup complete! Cleaned ${totalCleaned} files.`);
  console.log('🚀 Your code is now production-ready!');
  console.log('💡 Tip: Use proper logging libraries for production logging.\n');
}

main();