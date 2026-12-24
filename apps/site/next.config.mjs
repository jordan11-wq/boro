/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  devIndicators: false,
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ['lucide-react', '@boro/ui', '@boro/core'],
  },
  transpilePackages: ['@boro/core', '@boro/ui'],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
