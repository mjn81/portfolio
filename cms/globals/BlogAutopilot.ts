import type { GlobalConfig } from 'payload'
import { hiddenBelow, isAdmin } from '../access'

export const BlogAutopilot: GlobalConfig = {
  slug: 'blog-autopilot',
  admin: { group: 'Autopilot', hidden: hiddenBelow('admin') },
  access: { read: isAdmin, update: isAdmin },
  fields: [
    { name: 'enabled', type: 'checkbox', defaultValue: false },
    { name: 'mode', type: 'select', defaultValue: 'review', options: [{ label: 'Drafts wait for my approval', value: 'review' }, { label: 'Publish on its own', value: 'auto' }] },
    { name: 'postsPerWeek', type: 'number', defaultValue: 2 },
    { name: 'checkEveryHours', type: 'number', defaultValue: 6 },
    { name: 'writerModel', type: 'text', defaultValue: 'deepseek/deepseek-chat-v3.1' },
    { name: 'judgeModel', type: 'text', defaultValue: 'deepseek/deepseek-chat-v3.1' },
    { name: 'generateCover', type: 'checkbox', defaultValue: true, admin: { description: 'Draw a cover for every post, in a style picked at random.' } },
    { name: 'imageModel', type: 'text', defaultValue: 'google/gemini-nano-banana-3', admin: { description: 'OpenRouter model that draws the covers.' } },
    { name: 'voice', type: 'textarea', admin: { description: 'How posts should sound. Used in every writing prompt.' } },
    { name: 'lastRunAt', type: 'date', admin: { readOnly: true } },
  ],
}
