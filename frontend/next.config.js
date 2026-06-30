/** @type {import('next').NextConfig} */
const nextConfig = {
  // Generate build ID with timestamp to force reload on all devices
  generateBuildId: async () => {
    return `build-${Date.now()}`
  },
  // Disable caching in dev to prevent this issue
  onDemandEntries: {
    maxInactiveAge: 1000 * 60 * 60,
  },
  images: {
    domains: ['localhost', 'your-s3-bucket.s3.amazonaws.com'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.amazonaws.com',
      },
    ],
  },
  env: {
    // REMOVE hardcoded localhost - let getBackendUrl() handle it dynamically
    // NEXT_PUBLIC_API_URL is intentionally undefined for dynamic detection
    // Force cache bust
    NEXT_PUBLIC_BUILD_TIME: Date.now().toString(),
  },
  // Allow network dev origins for LAN access
  experimental: {
    serverActions: {
      allowedOrigins: ['*'],
    },
  },
  // Allow dev server access from network IPs
  devIndicators: {
    buildActivity: true,
    buildActivityPosition: 'bottom-right',
  },
  // CRITICAL: Disable ALL caching for network devices
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          },
          {
            key: 'Pragma',
            value: 'no-cache',
          },
          {
            key: 'Expires',
            value: '0',
          },
        ],
      },
    ]
  },
  assetPrefix: undefined, // Ensures assets load from same origin
  // Add HTTPS support for development
  ...(process.env.NODE_ENV === 'development' && {
    webpack: (config) => {
      // Add HTTPS configuration for webpack dev server
      if (config.devServer) {
        config.devServer.https = {
          key: require('fs').readFileSync('./certificates/key.pem'),
          cert: require('fs').readFileSync('./certificates/cert.pem'),
        };
      }
      return config;
    }
  })
}

module.exports = nextConfig