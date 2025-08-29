/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Configure images domains if needed
  images: {
  // Keep images unoptimized on the server (Vercel will still serve efficiently)
  // Next will use its own platform-provided sharp during build
  unoptimized: true,
  disableStaticImages: true,
  },
  typescript: {
    // Dangerously allow production builds to successfully complete even if your project has type errors
    ignoreBuildErrors: false,
  },
  // Docker hot reload configuration
  webpack: (config, { dev, isServer }) => {
    // Ensure PNG imports resolve to URLs for use with native <img src={...} />
    // This avoids relying on Next/Image static imports and fixes "Module parse failed" for PNGs
    config.module = config.module || {};
    config.module.rules = config.module.rules || [];
    config.module.rules.push({
      test: /\.(png)$/i,
      type: 'asset/resource',
      generator: {
        filename: 'static/media/[name].[hash][ext]'
      }
    });

    // Fix for Node.js modules in client-side bundle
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
        url: false,
        zlib: false,
        http: false,
        https: false,
        assert: false,
        os: false,
        path: false,
      };
    }

    if (dev && !isServer) {
      config.watchOptions = {
        poll: 1000,
        aggregateTimeout: 300,
      }
    }
    return config
  },
  // Handle dev tunnels and forwarded hosts
  experimental: {
    serverActions: {
      // Allow all origins in development for dev tunnels
      allowedOrigins: process.env.NODE_ENV === 'development' 
        ? ['*'] 
        : [
            'localhost:3000',
            '*.devtunnels.ms',
            '*.inc1.devtunnels.ms'
          ],
      // Increase body size limit for larger uploads (optimized for compressed images)
      bodySizeLimit: '10mb'
    }
  },
  // Add headers configuration for dev tunnels and upload optimization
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
        ],
      },
      // Optimize upload endpoints
      {
        source: '/api/uploadthing/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
          {
            key: 'Connection',
            value: 'keep-alive',
          },
          {
            key: 'X-Upload-Optimized',
            value: 'true',
          },
        ],
      },
    ];
  },
};

export default nextConfig;