/**
 * Feeds sample updates to the bot with a fake transport (no network) against the local database,
 * then removes what it created. Run: pnpm test:telegram
 */
import assert from 'node:assert/strict'
import { getPayload } from 'payload'

import { handleUpdate, type Update } from '../cms/telegram/bot'
import { setMailSender, type Mail } from '../cms/telegram/mail'
import { notifyDraft, notifyNewMessage } from '../cms/telegram/notify'
import { setTransport } from '../cms/telegram/transport'
import config from '../payload.config'

if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? '')) throw new Error('Tests only run against a local database.')

const OWNER = 424242
const STRANGER = 999001
process.env.TELEGRAM_CHAT_ID = String(OWNER)
process.env.TELEGRAM_BOT_TOKEN = 'test'
for (const k of ['SMTP_HOST', 'SMTP_FROM']) delete process.env[k]

type Call = { method: string; params: any }
let calls: Call[] = []
let messageId = 100
setTransport({
  async call(method: string, params: any = {}) {
    calls.push({ method, params })
    if (method === 'getFile') return { file_path: 'documents/cv.pdf' } as never
    return { message_id: ++messageId } as never
  },
  async download() {
    return Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\nxref\n0 1\n0000000000 65535 f \ntrailer<</Root 1 0 R>>\nstartxref\n30\n%%EOF\n')
  },
})

const payload = await getPayload({ config })
let n = 0
const run = async (u: Omit<Update, 'update_id'>) => {
  calls = []
  await handleUpdate(payload, { update_id: ++n, ...u })
  return calls
}
const owner = { id: OWNER }
const chat = { id: OWNER, type: 'private' }
const text = (t: string) => run({ message: { chat, from: owner, text: t } })
const press = (data: string) => run({ callback_query: { id: `q${n}`, from: owner, data, message: { chat } } })
const sent = () => calls.filter((c) => c.method === 'sendMessage')
const said = () => sent().map((c) => c.params.text).join('\n')
const buttons = () => sent().flatMap((c) => c.params.reply_markup?.inline_keyboard?.flat() ?? []) as { text: string; callback_data?: string }[]
const button = (label: string) => {
  const b = buttons().find((x) => x.text === label)
  assert.ok(b?.callback_data, `no "${label}" button in: ${said()}`)
  return b.callback_data
}
/** Presses a button, checks it only asks, then answers. */
const answer = async (answerWith: 'Yes' | 'Cancel') => press(button(answerWith))

let passed = 0
const test = async (name: string, fn: () => Promise<void>) => {
  try {
    await fn()
    passed++
    console.log(`  ok  ${name}`)
  } catch (err) {
    console.log(`FAIL  ${name}: ${(err as Error).message}`)
    process.exitCode = 1
  }
}

const stamp = Date.now()
const o = { overrideAccess: true } as const
const msg = await payload.create({ collection: 'messages', ...o, data: { name: 'Test Sender', email: 'sender@example.com', topic: 'A project', subject: 'Hello', message: 'x'.repeat(500), status: 'new' } })
const post = await payload.create({ collection: 'posts', ...o, draft: true, data: { title: `Bot test ${stamp}`, slug: `bot-test-${stamp}`, excerpt: 'E', content: '## A\n\nBody', _status: 'draft' } })
const source = await payload.create({ collection: 'blog-sources', ...o, data: { name: `Test source ${stamp}`, url: `https://example.com/${stamp}`, kind: 'rss', enabled: false } })
const before = await payload.findGlobal({ slug: 'blog-autopilot', ...o })
const resumeBefore = (await payload.findGlobal({ slug: 'site-settings', ...o, depth: 0 })).resume
const status = async () => (await payload.findByID({ collection: 'messages', id: msg.id, ...o })).status
const postStatus = async () => (await payload.findByID({ collection: 'posts', id: post.id, ...o }))._status
const invited = `bot-test-${stamp}@example.com`
const media: number[] = []

await test('stranger gets one line, once, and nothing happens', async () => {
  const from = { id: STRANGER }
  const theirs = { id: STRANGER, type: 'private' }
  await run({ message: { chat: theirs, from, text: '/inbox' } })
  assert.deepEqual(calls.map((c) => [c.method, c.params.text]), [['sendMessage', 'This bot is private.']])
  await run({ message: { chat: theirs, from, text: `/invite evil@example.com admin` } })
  assert.equal(calls.length, 0)
  await run({ callback_query: { id: 'x', from, data: `msg:spam:${msg.id}`, message: { chat: theirs } } })
  assert.equal(sent().length, 0)
  assert.equal(await status(), 'new')
})

await test('a button press from anyone but the owner does nothing', async () => {
  await run({ callback_query: { id: 'y', from: { id: STRANGER }, data: `msg:spam:${msg.id}`, message: { chat } } })
  assert.ok(!calls.some((c) => c.method === 'sendMessage' && c.params.chat_id === OWNER))
  assert.equal(await status(), 'new')
})

await test('added to a group or channel: leaves at once', async () => {
  for (const type of ['group', 'supergroup', 'channel']) {
    await run({ my_chat_member: { chat: { id: -100123, type }, from: owner, new_chat_member: { status: 'member' } } })
    assert.deepEqual(calls.map((c) => c.method), ['leaveChat'])
  }
  await run({ message: { chat: { id: -100123, type: 'group' }, from: owner, text: '/menu' } })
  assert.deepEqual(calls.map((c) => c.method), ['leaveChat'])
})

await test('/menu, /start, /help', async () => {
  await text('/menu')
  assert.deepEqual(buttons().map((b) => b.text), ['Inbox', 'Drafts', 'Posts', 'Autopilot', 'Invite someone', 'Update CV', 'Site stats', 'Settings'])
  await text('/start')
  assert.match(said(), /What do you want to do/)
  await text('/help')
  assert.match(said(), /\/invite email role/)
  await text('/nonsense')
  assert.match(said(), /Unknown command/)
})

await test('every menu button answers', async () => {
  for (const m of ['inbox', 'drafts', 'posts', 'autopilot', 'invite', 'cv', 'stats', 'settings']) {
    await press(`menu:${m}`)
    assert.ok(sent().length > 0, m)
    assert.equal(calls[0].method, 'answerCallbackQuery')
  }
})

await test('new message notification', async () => {
  calls = []
  await notifyNewMessage(payload, msg)
  assert.match(said(), /New message from the site\nFrom Test Sender, sender@example.com\nAbout A project/)
  assert.ok(said().length < 600)
  assert.deepEqual(buttons().map((b) => b.text), ['Reply', 'Spam'])
  assert.match(said(), /\/admin\/collections\/messages\//)
})

await test('/inbox, mark read and spam ask first', async () => {
  await text('/inbox')
  assert.match(said(), /Test Sender/)
  await press(`msg:read:${msg.id}`)
  assert.equal(await status(), 'new')
  await answer('Cancel')
  assert.equal(await status(), 'new')
  await press(`msg:read:${msg.id}`)
  const yes = button('Yes')
  await press(yes)
  assert.equal(await status(), 'read')
  await press(yes)
  assert.match(said(), /expired/)
  await press(`msg:spam:${msg.id}`)
  assert.equal(await status(), 'read')
  await answer('Yes')
  assert.equal(await status(), 'spam')
})

await test('reply without SMTP sends the address back', async () => {
  await press(`msg:reply:${msg.id}`)
  assert.match(said(), /sender@example\.com/)
})

await test('reply with SMTP: confirm, then email and mark replied', async () => {
  const mails: Mail[] = []
  process.env.SMTP_HOST = 'smtp.invalid'
  process.env.SMTP_FROM = 'site@example.com'
  setMailSender(async (m) => void mails.push(m))
  await press(`msg:reply:${msg.id}`)
  await text('Thanks, talk soon.')
  assert.equal(mails.length, 0)
  await answer('Yes')
  assert.deepEqual(mails, [{ to: 'sender@example.com', subject: 'Re: Hello', text: 'Thanks, talk soon.' }])
  assert.equal(await status(), 'replied')
  delete process.env.SMTP_HOST
  delete process.env.SMTP_FROM
})

await test('draft notification, /drafts, preview', async () => {
  calls = []
  await notifyDraft(payload, { postId: post.id, title: post.title, sourceName: 'Src', readTime: '3 min read', seoIssues: [], published: false, slug: post.slug })
  assert.match(said(), /Draft ready.*\nFrom Src\. About 3 min read\. SEO check passed\./s)
  assert.deepEqual(buttons().map((b) => b.text), ['Publish', 'Preview', 'Reject'])
  await text('/drafts')
  assert.match(said(), new RegExp(post.title))
  await press(`post:view:${post.id}`)
  assert.match(said(), /Body[\s\S]*\/admin\/collections\/posts\//)
})

await test('publish and unpublish ask first', async () => {
  await press(`post:pub:${post.id}`)
  assert.equal(await postStatus(), 'draft')
  await answer('Yes')
  assert.equal(await postStatus(), 'published')
  await text('/posts')
  assert.match(said(), new RegExp(post.title))
  await press(`post:rej:${post.id}`)
  assert.match(said(), /Unpublish it first/)
  await press(`post:unpub:${post.id}`)
  assert.equal(await postStatus(), 'published')
  await answer('Yes')
  assert.equal(await postStatus(), 'draft')
})

await test('reject deletes the draft only after Yes', async () => {
  await press(`post:rej:${post.id}`)
  assert.equal((await payload.count({ collection: 'posts', ...o, where: { id: { equals: post.id } } })).totalDocs, 1)
  await answer('Yes')
  assert.equal((await payload.count({ collection: 'posts', ...o, where: { id: { equals: post.id } } })).totalDocs, 0)
})

await test('/autopilot: on/off, mode, sources, run now all ask first', async () => {
  await text('/autopilot')
  assert.deepEqual(buttons().map((b) => b.callback_data), ['ap:toggle', 'ap:mode', 'ap:run', 'ap:src'])
  const global = () => payload.findGlobal({ slug: 'blog-autopilot', ...o })
  await press('ap:toggle')
  assert.equal((await global()).enabled, before.enabled)
  await answer('Yes')
  assert.equal((await global()).enabled, !before.enabled)
  await press('ap:mode')
  assert.equal((await global()).mode, before.mode)
  await answer('Yes')
  assert.notEqual((await global()).mode, before.mode)
  await press('ap:src')
  assert.ok(buttons().some((b) => b.text === `Off - ${source.name}`))
  await press(`ap:s:${source.id}`)
  assert.equal((await payload.findByID({ collection: 'blog-sources', id: source.id, ...o })).enabled, false)
  await answer('Yes')
  assert.equal((await payload.findByID({ collection: 'blog-sources', id: source.id, ...o })).enabled, true)
  await press('ap:run')
  assert.match(said(), /Run the autopilot now/)
  await answer('Cancel')
})

await test('/invite, /people, cancel invite', async () => {
  const exists = async () => (await payload.count({ collection: 'users', ...o, where: { email: { equals: invited } } })).totalDocs
  await text('/invite nobody owner')
  assert.match(said(), /Use: \/invite/)
  await text(`/invite ${invited} writer`)
  assert.equal(await exists(), 0)
  await answer('Yes')
  assert.equal(await exists(), 1)
  assert.match(said(), /\/admin\/reset\/[0-9a-f]+/)
  await text('/people')
  assert.match(said(), new RegExp(`${invited} - writer \\(invite pending\\)`))
  await press(button(`Cancel invite: ${invited}`))
  assert.equal(await exists(), 1)
  await answer('Yes')
  assert.equal(await exists(), 0)
})

await test('/cv and a PDF: confirm, store in media, set as resume', async () => {
  await text('/cv')
  assert.match(said(), /Send me a PDF/)
  await run({ message: { chat, from: owner, document: { file_id: 'f', file_name: 'notes.txt', mime_type: 'text/plain' } } })
  assert.match(said(), /has to be a PDF/)
  await run({ message: { chat, from: owner, document: { file_id: 'f', file_name: `cv-test-${stamp}.pdf`, mime_type: 'application/pdf', file_size: 60 } } })
  assert.ok(!calls.some((c) => c.method === 'getFile'))
  await answer('Yes')
  assert.match(said(), /CV is updated/)
  const s = await payload.findGlobal({ slug: 'site-settings', ...o, depth: 1 })
  const file = s.resume as { id: number; filename: string }
  media.push(file.id)
  assert.match(file.filename, /^cv-test-/)
})

await test('/stats and /settings', async () => {
  await text('/stats')
  assert.match(said(), /Messages: \d+ \(\d+ new\)\nDrafts: \d+\nPublished posts: \d+\nProjects: \d+/)
  await text('/settings')
  assert.match(said(), /Replies by email: not set up/)
})

// Put everything back.
await payload.updateGlobal({ slug: 'blog-autopilot', ...o, data: { enabled: before.enabled, mode: before.mode } })
await payload.updateGlobal({ slug: 'site-settings', ...o, data: { resume: (resumeBefore as number | null) ?? null } })
for (const id of media) await payload.delete({ collection: 'media', id, ...o })
await payload.delete({ collection: 'messages', id: msg.id, ...o })
await payload.delete({ collection: 'blog-sources', id: source.id, ...o })
await payload.delete({ collection: 'posts', ...o, where: { id: { equals: post.id } } })
await payload.delete({ collection: 'users', ...o, where: { email: { equals: invited } } })

console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}`)
process.exit(process.exitCode ?? 0)
