import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  transpilePackages: ['@utsavly/shared'],
};

export default nextConfig;
