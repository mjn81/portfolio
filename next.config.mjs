import { withPayload } from '@payloadcms/next/withPayload'

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  images: {
    // 90 is used for project covers, which carry small UI text.
    qualities: [75, 90],
    localPatterns: [{ pathname: '/api/media/**' }, { pathname: '/**' }],
  },
  serverExternalPackages: ['@google-analytics/data', 'sharp'],
  // The site and the CMS each have a root layout, so unmatched URLs need app/global-not-found.tsx.
  experimental: { globalNotFound: true },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
