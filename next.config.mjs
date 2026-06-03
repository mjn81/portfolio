/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
  serverExternalPackages: ['@google-analytics/data', 'jsonwebtoken', 'bcryptjs'],
}

export default nextConfig
