/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  reactStrictMode: true,
  devIndicators: false,
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  transpilePackages: ['@boro/core', '@boro/ui'],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
