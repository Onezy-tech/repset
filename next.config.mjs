/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  // Configure images domains if needed
  images: {
    unoptimized: true
  },
  typescript: {
    // Dangerously allow production builds to successfully complete even if your project has type errors
    ignoreBuildErrors: false,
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
  webpack: (config) => {
    config.watchOptions = {
      poll: 1000, 
      aggregateTimeout: 300,
      ignored: ['**/node_modules', '**/.git', '**/.next'],
    };
    
    // Exclude server-only packages from client bundle
    if (!config.isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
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
    
    return config;
  },
};

export default nextConfig;