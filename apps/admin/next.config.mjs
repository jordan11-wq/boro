/** @type {import('next').NextConfig} */
const nextConfig = {
  // Désactive l'API Image Optimization Next.js (défense en profondeur côté back-office)
  images: {
    unoptimized: true,
  },
  transpilePackages: ['@boro/core', '@boro/ui'],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
