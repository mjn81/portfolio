import { postgresAdapter } from '@payloadcms/db-postgres'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { autopilotJobs } from './cms/autopilot/jobs'
import { AutopostItems } from './cms/collections/AutopostItems'
import { BlogSources } from './cms/collections/BlogSources'
import { Media } from './cms/collections/Media'
import { Messages } from './cms/collections/Messages'
import { Posts } from './cms/collections/Posts'
import { Projects } from './cms/collections/Projects'
import { Tags } from './cms/collections/Tags'
import { Users } from './cms/collections/Users'
import { BlogAutopilot } from './cms/globals/BlogAutopilot'
import { SiteSettings } from './cms/globals/SiteSettings'
import { migrations } from './cms/migrations'
import { startTelegramPolling } from './cms/telegram/polling'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  admin: {
    user: 'users',
    importMap: { baseDir: dirname },
    meta: { titleSuffix: ' | MJN Studio' },
  },
  graphQL: { disable: true },
  collections: [Users, Media, Posts, Tags, Projects, Messages, BlogSources, AutopostItems],
  globals: [SiteSettings, BlogAutopilot],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'cms/payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '', max: 4 },
    migrationDir: path.resolve(dirname, 'cms/migrations'),
    prodMigrations: migrations,
  }),
  sharp,
  // Blog autopilot (cron only when AUTOPILOT_AUTORUN=1).
  jobs: autopilotJobs,
  // Telegram bot long polling (only when TELEGRAM_MODE=polling).
  onInit: async (payload) => {
    startTelegramPolling(payload)
  },
  plugins: [
    seoPlugin({
      collections: ['posts', 'projects'],
      uploadsCollection: 'media',
      tabbedUI: true,
      generateTitle: ({ doc }) => (doc as { title?: string })?.title || '',
      generateDescription: ({ doc }) => (doc as { excerpt?: string; description?: string })?.excerpt || (doc as { description?: string })?.description || '',
    }),
  ],
})
