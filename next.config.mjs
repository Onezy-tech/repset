/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'standalone',
  
  // Image optimization
  images: {
    formats: ['image/webp', 'image/avif'],
    dangerouslyAllowSVG: true,
    unoptimized: false, // Keep optimization enabled for static images
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'readdy.ai',
        port: '',
        pathname: '/api/**',
      },
      {
        protocol: 'https',
        hostname: 'static.exercisedb.dev',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'utfs.io',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'r46ofduexq.ufs.sh',
        port: '',
        pathname: '/**',
      },
    ],
    // Disable optimization for animated images
    loader: 'default',
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Environment variables
  env: {
    NEXT_PUBLIC_RAZORPAY_KEY_ID: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    NEXT_PUBLIC_CLERK_DOMAIN: process.env.NEXT_PUBLIC_CLERK_DOMAIN,
    NEXT_PUBLIC_GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
  },

  // TypeScript configuration
  typescript: {
    ignoreBuildErrors: false,
  },



  // ESLint configuration
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Webpack configuration
  webpack: (config, { dev, isServer, nextRuntime }) => {
    // Handle PNG imports
    config.module.rules.push({
      test: /\.(png|jpe?g|gif|svg)$/i,
      type: 'asset/resource',
      generator: {
        filename: 'static/media/[name].[hash][ext]',
      },
    });

    // Optimize for Edge Runtime (middleware)
    if (nextRuntime === 'edge') {
      config.resolve.alias = {
        ...config.resolve.alias,
        // Prevent heavy imports in middleware
        '@prisma/client': false,
        '@trpc/server': false,
        '@upstash/redis': false,
      };
    }

    // Server-side externals to prevent bundling issues
    if (isServer) {
      config.externals = config.externals || [];
      
      // Externalize Prisma for server builds to prevent bundling issues
      config.externals.push({
        '@prisma/client': 'commonjs @prisma/client',
        '@upstash/redis': 'commonjs @upstash/redis'
      });
    }

    // Client-side configuration - prevent server-only modules from being bundled
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        dns: false,
        child_process: false,
        tls: false,
        crypto: false,
        stream: false,
        util: false,
        url: false,
        zlib: false,
        http: false,
        https: false,
        assert: false,
        os: false,
        path: false,
      };

      // Completely prevent Prisma from being included in client bundle
      config.resolve.alias = {
        ...config.resolve.alias,
        '@prisma/client': false,
        '@prisma/adapter-pg': false,
      };

      // Add externals for client-side to prevent bundling
      config.externals = config.externals || [];
      config.externals.push({
        '@prisma/client': 'commonjs @prisma/client',
        '@prisma/adapter-pg': 'commonjs @prisma/adapter-pg',
      });
    }

    // Development optimizations
    if (dev) {
      // Client-side optimizations
      if (!isServer) {
        config.watchOptions = {
          poll: 1000,
          aggregateTimeout: 300,
          ignored: /node_modules/,
        };
        
        // Improve chunk loading reliability
        config.optimization = {
          ...config.optimization,
          removeAvailableModules: false,
          removeEmptyChunks: false,
          splitChunks: {
            chunks: 'all',
            cacheGroups: {
              default: {
                minChunks: 2,
                priority: -20,
                reuseExistingChunk: true,
              },
              vendor: {
                test: /[\\/]node_modules[\\/]/,
                name: 'vendors',
                priority: -10,
                chunks: 'all',
              },
            },
          },
        };
      }
      
      // Faster builds with better caching
      config.cache = {
        type: 'filesystem',
      };
    }

    return config;
  },

  // Experimental features
  experimental: {
    serverActions: {
      allowedOrigins: process.env.NODE_ENV === 'development' 
        ? ['*'] 
        : ['localhost:3000', '*.vercel.app'],
      bodySizeLimit: '10mb',
    },
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
    // Development performance improvements
    ...(process.env.NODE_ENV === 'development' && {
      optimizeCss: false,
    }),
  },

  // Turbopack configuration (moved from experimental.turbo)
  ...(process.env.NODE_ENV === 'development' && {
    turbopack: {
      rules: {
        '*.svg': {
          loaders: ['@svgr/webpack'],
          as: '*.js',
        },
      },
    },
  }),

  // Development server configuration
  ...(process.env.NODE_ENV === 'development' && {
    devIndicators: {
      position: 'bottom-right',
    },
    onDemandEntries: {
      maxInactiveAge: 25 * 1000,
      pagesBufferLength: 2,
    },
  }),

  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              // Enhanced script-src for Razorpay with integrity checks and fallback handling
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com https://*.clerk.accounts.dev https://clerk.com https://clerk.repset.in https://clerk.repset.onezy.in https://*.clerk.repset.onezy.in https://challenges.cloudflare.com https://checkout.razorpay.com https://browser.sentry-cdn.com https://cdn.razorpay.com https://js.razorpay.com https://www.googletagmanager.com",
              // Enhanced script-src-elem for Razorpay script loading and Vercel Live
              "script-src-elem 'self' 'unsafe-inline' https://maps.googleapis.com https://maps.gstatic.com https://*.clerk.accounts.dev https://clerk.com https://clerk.repset.in https://clerk.repset.onezy.in https://*.clerk.repset.onezy.in https://challenges.cloudflare.com https://checkout.razorpay.com https://browser.sentry-cdn.com https://cdn.razorpay.com https://js.razorpay.com https://www.googletagmanager.com https://vercel.live https://*.vercel.live",
              // Enhanced style-src for Razorpay checkout styling
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://maps.googleapis.com https://cdn.jsdelivr.net https://checkout.razorpay.com https://cdn.razorpay.com",
              // Enhanced img-src for Razorpay logos, payment method icons, and UploadThing CDN
              "img-src 'self' data: blob: https: https://maps.googleapis.com https://maps.gstatic.com https://static.exercisedb.dev https://images.unsplash.com https://utfs.io https://*.utfs.io https://uploadthing.com https://*.uploadthing.com https://*.clerk.accounts.dev https://clerk.repset.in https://clerk.repset.onezy.in https://*.clerk.repset.onezy.in https://cdn.razorpay.com https://checkout.razorpay.com https://*.razorpay.com",
              // Enhanced font-src for Razorpay fonts
              "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net https://checkout.razorpay.com https://cdn.razorpay.com",
              // Enhanced connect-src for Razorpay API calls, UploadThing, analytics, Socket.io server, and Vercel Live
              "connect-src 'self' https://maps.googleapis.com https://maps.googleapis.com/maps/api/mapsjs/gen_204 https://maps.googleapis.com/maps/api/geocode/json https://maps.gstatic.com https://onezy-exercisedb.vercel.app https://api.openai.com https://*.clerk.accounts.dev https://clerk.com https://clerk.repset.in https://clerk.repset.onezy.in https://*.clerk.repset.onezy.in https://clerk-telemetry.com https://api.razorpay.com https://checkout.razorpay.com https://lumberjack.razorpay.com https://analytics.razorpay.com https://cdn.razorpay.com https://sea1.ingest.uploadthing.com https://*.ingest.uploadthing.com https://api.uploadthing.com https://uploadthing.com https://repset-socket-server.onrender.com https://www.google-analytics.com https://analytics.google.com https://vercel.live https://*.vercel.live wss: ws:",
              // Enhanced frame-src for Razorpay checkout iframe, 3DS authentication, and Vercel Live
              "frame-src 'self' https://maps.googleapis.com https://*.clerk.accounts.dev https://clerk.repset.in https://clerk.repset.onezy.in https://*.clerk.repset.onezy.in https://challenges.cloudflare.com https://api.razorpay.com https://checkout.razorpay.com https://3ds.razorpay.com https://bank-redirects.razorpay.com https://vercel.live https://*.vercel.live",
              // Enhanced worker-src for Razorpay service workers
              "worker-src 'self' blob: https://checkout.razorpay.com",
              // Enhanced child-src for Razorpay payment flows
              "child-src 'self' https://checkout.razorpay.com https://api.razorpay.com",
              "object-src 'none'",
              "base-uri 'self'",
              // Enhanced form-action for Razorpay payment submissions
              "form-action 'self' https://api.razorpay.com https://checkout.razorpay.com",
              // Enhanced media-src for Razorpay media content
              "media-src 'self' https://checkout.razorpay.com https://cdn.razorpay.com",
              // Report violations to our CSP monitoring endpoint
              "report-uri /api/csp-violation"
            ].join('; ')
          },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
    ];
  },

  // Redirects
  async redirects() {
    return [
      {
        source: '/dashboard',
        destination: '/',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;