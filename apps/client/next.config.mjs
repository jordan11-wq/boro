/** @type {import('next').NextConfig} */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || '';
const isVercelUnified = Boolean(process.env.VERCEL && basePath);

const nextConfig = {
  ...(basePath ? { basePath } : {}),
  ...(!isVercelUnified ? { output: 'export' } : {}),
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
