import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@tracemind/types', '@tracemind/validation'],
};

export default nextConfig;
