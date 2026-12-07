/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // 90 is used for project covers, which carry small UI text.
    qualities: [75, 90],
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
