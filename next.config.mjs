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
      bodySizeLimit: '2mb'
    }
  },
  // Add headers configuration for dev tunnels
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
    ];
  },
};

export default nextConfig;