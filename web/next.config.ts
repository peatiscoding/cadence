import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'export',
  distDir: 'build',
  images: { unoptimized: true },
  transpilePackages: ['@cadence/shared', '@cadence/api-client'],
}

export default nextConfig
