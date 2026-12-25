/** @type {import('next').NextConfig} */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || '';

const nextConfig = {
  ...(basePath ? { basePath } : {}),
  compress: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  devIndicators: false,
  // Désactive l'API Image Optimization Next.js (défense en profondeur côté back-office)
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
