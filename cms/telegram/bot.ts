import type { Payload } from 'payload'

import { runAutopilot } from '../autopilot/run'
import { cancelInvite, createInvite } from '../invites'
import type { Role } from '../access'
import { clip, linkable, ownerId, say, send, siteUrl, type Button, type Keyboard } from './api'
import { confirm, take } from './confirm'
import { sendMail, smtpConfigured } from './mail'
import { transport } from './transport'

type Chat = { id: number; type: string }
type User = { id: number }
type Document = { file_id: string; file_name?: string; mime_type?: string; file_size?: number }
type Message = { chat: Chat; from?: User; text?: string; document?: Document }
export type Update = {
  update_id: number
  message?: Message
  channel_post?: Message
  callback_query?: { id: string; from: User; data?: string; message?: { chat: Chat } }
  my_chat_member?: { chat: Chat; from: User; new_chat_member?: { status?: string } }
}

const MAX_PDF = 20 * 1024 * 1024 // Telegram's getFile limit.

const g = globalThis as unknown as { __tgStrangers?: Set<number>; __tgReply?: { messageId: number; expires: number } }
const strangers = (g.__tgStrangers ??= new Set<number>())

const isOwner = (chat: Chat | undefined, from: User | undefined) => {
  const id = ownerId()
  return id !== null && chat?.type === 'private' && chat.id === id && from?.id === id
}

/** A stranger gets this one line, once, and nothing else happens. */
async function refuse(chatId: number) {
  if (strangers.has(chatId)) return
  if (strangers.size > 1_000) strangers.clear()
  strangers.add(chatId)
  await send(chatId, 'This bot is private.')
}

const leave = (chatId: number) => transport().call('leaveChat', { chat_id: chatId })

export async function handleUpdate(payload: Payload, update: Update) {
  if (update.my_chat_member) {
    const { chat, new_chat_member: member } = update.my_chat_member
    if (chat.type !== 'private' && !['left', 'kicked'].includes(member?.status ?? '')) await leave(chat.id)
    return
  }
  const groupMessage = update.message ?? update.channel_post
  if (groupMessage && groupMessage.chat.type !== 'private') {
    await leave(groupMessage.chat.id).catch(() => undefined)
    return
  }
  if (update.callback_query) {
    const q = update.callback_query
    const owner = isOwner(q.message?.chat, q.from)
    await transport().call('answerCallbackQuery', { callback_query_id: q.id }).catch(() => undefined)
    if (!owner) {
      await refuse(q.from.id)
      return
    }
    await guard(payload, () => onButton(payload, q.data ?? ''))
    return
  }
  const msg = update.message
  if (!msg) return
  if (!isOwner(msg.chat, msg.from)) {
    await refuse(msg.chat.id)
    return
  }
  await guard(payload, () => onMessage(payload, msg))
}

async function guard(payload: Payload, run: () => Promise<unknown>) {
  try {
    await run()
  } catch (err) {
    payload.logger.error(`Telegram command failed: ${(err as Error).message}`)
    await say(`That didn't work: ${clip((err as Error).message, 300)}`).catch(() => undefined)
  }
}

async function onMessage(payload: Payload, msg: Message) {
  if (msg.document) return onDocument(payload, msg.document)
  const text = msg.text?.trim()
  if (!text) return say('I only understand text commands and a PDF for the CV. /help')

  if (!text.startsWith('/')) {
    const reply = g.__tgReply
    g.__tgReply = undefined
    if (reply && reply.expires > Date.now()) return confirmReply(payload, reply.messageId, text)
    return say('Not sure what to do with that. /menu')
  }
  g.__tgReply = undefined

  const [command, ...args] = text.split(/\s+/)
  switch (command.split('@')[0].toLowerCase()) {
    case '/start':
    case '/menu':
      return menu()
    case '/inbox':
      return inbox(payload)
    case '/drafts':
      return posts(payload, 'draft')
    case '/posts':
      return posts(payload, 'published')
    case '/autopilot':
      return autopilot(payload)
    case '/invite':
      return invite(payload, args)
    case '/people':
      return people(payload)
    case '/cv':
      return cvHelp(payload)
    case '/stats':
      return stats(payload)
    case '/settings':
      return settings(payload)
    case '/cancel':
      return say('Cancelled.')
    case '/help':
      return help()
    default:
      return say('Unknown command. /help')
  }
}

async function onButton(payload: Payload, data: string) {
  const [kind, a, b] = data.split(':')
  if (kind === 'ok' || kind === 'no') {
    const run = take(a)
    if (kind === 'no') return say('Cancelled. Nothing changed.')
    if (!run) return say('That button expired. Start again from /menu.')
    const done = await run()
    if (done) await say(done)
    return
  }
  if (kind === 'menu') {
    const screens: Record<string, () => Promise<unknown>> = {
      inbox: () => inbox(payload),
      drafts: () => posts(payload, 'draft'),
      posts: () => posts(payload, 'published'),
      autopilot: () => autopilot(payload),
      invite: () => say('Send: /invite email role\nRole is writer, editor or admin.\n/people shows who has access.'),
      cv: () => cvHelp(payload),
      stats: () => stats(payload),
      settings: () => settings(payload),
    }
    return screens[a]?.()
  }
  if (kind === 'msg') return onMessageButton(payload, a, Number(b))
  if (kind === 'post') return onPostButton(payload, a, Number(b))
  if (kind === 'ap') return onAutopilotButton(payload, a, Number(b))
  if (kind === 'people' && a === 'cancel') {
    const u = await payload.findByID({ collection: 'users', id: Number(b), overrideAccess: true })
    return confirm(`Cancel the invite for ${u.email}? The unused account is deleted.`, async () => {
      await cancelInvite(payload, u.id)
      return `Invite for ${u.email} cancelled.`
    })
  }
}

const menu = () =>
  say('What do you want to do?', [
    [{ text: 'Inbox', callback_data: 'menu:inbox' }, { text: 'Drafts', callback_data: 'menu:drafts' }],
    [{ text: 'Posts', callback_data: 'menu:posts' }, { text: 'Autopilot', callback_data: 'menu:autopilot' }],
    [{ text: 'Invite someone', callback_data: 'menu:invite' }, { text: 'Update CV', callback_data: 'menu:cv' }],
    [{ text: 'Site stats', callback_data: 'menu:stats' }, { text: 'Settings', callback_data: 'menu:settings' }],
  ])

const help = () =>
  say(
    [
      '/menu - all actions as buttons',
      '/inbox - latest messages',
      '/drafts - drafts waiting',
      '/posts - published posts',
      '/autopilot - on, off, mode, run now, sources',
      '/invite email role - invite a writer, editor or admin',
      '/people - who has access',
      '/cv - replace the CV (then send a PDF)',
      '/stats - counts',
      '/settings - current settings',
      '/cancel - stop writing a reply',
    ].join('\n'),
  )

// ---------- Inbox ----------

async function inbox(payload: Payload) {
  const { docs, totalDocs } = await payload.find({
    collection: 'messages',
    overrideAccess: true,
    where: { status: { in: ['new', 'read'] } },
    sort: '-createdAt',
    limit: 5,
  })
  if (!docs.length) return say('Inbox is empty.')
  await say(`${totalDocs} message(s). Latest ${docs.length}:`)
  for (const m of docs) {
    const row: Button[] = [{ text: 'Reply', callback_data: `msg:reply:${m.id}` }]
    if (m.status === 'new') row.push({ text: 'Mark read', callback_data: `msg:read:${m.id}` })
    row.push({ text: 'Spam', callback_data: `msg:spam:${m.id}` })
    const admin = `${siteUrl()}/admin/collections/messages/${m.id}`
    if (linkable(admin)) row.push({ text: 'Open', url: admin })
    await say(`${m.status === 'new' ? 'New. ' : ''}${m.name}, ${m.email}\n${m.topic || m.subject || ''}\n\n"${clip(m.message, 300)}"`, [row])
  }
}

async function onMessageButton(payload: Payload, action: string, id: number) {
  const m = await payload.findByID({ collection: 'messages', id, overrideAccess: true })
  const setStatus = (status: 'read' | 'spam') => payload.update({ collection: 'messages', id, overrideAccess: true, data: { status } })
  if (action === 'read') {
    return confirm(`Mark the message from ${m.name} as read?`, async () => {
      await setStatus('read')
      return 'Marked as read.'
    })
  }
  if (action === 'spam') {
    return confirm(`Mark the message from ${m.name} as spam?`, async () => {
      await setStatus('spam')
      return 'Marked as spam.'
    })
  }
  if (action === 'reply') {
    if (!smtpConfigured()) return say(`Email is not set up on the server. Reply from your mail app to:\n${m.email}`)
    g.__tgReply = { messageId: id, expires: Date.now() + 30 * 60_000 }
    return say(`Write your reply to ${m.name} as the next message. /cancel to stop.`)
  }
}

async function confirmReply(payload: Payload, id: number, text: string) {
  const m = await payload.findByID({ collection: 'messages', id, overrideAccess: true })
  await confirm(`Email this to ${m.email}?\n\n${clip(text, 3000)}`, async () => {
    await sendMail({ to: m.email, subject: `Re: ${m.subject || 'your message'}`, text })
    await payload.update({ collection: 'messages', id, overrideAccess: true, data: { status: 'replied' } })
    return `Sent to ${m.email}.`
  })
}

// ---------- Posts ----------

async function posts(payload: Payload, status: 'draft' | 'published') {
  const { docs, totalDocs } = await payload.find({
    collection: 'posts',
    overrideAccess: true,
    draft: status === 'draft',
    where: { _status: { equals: status } },
    sort: '-updatedAt',
    limit: 8,
    depth: 0,
  })
  if (!docs.length) return say(status === 'draft' ? 'No drafts waiting.' : 'No published posts yet.')
  await say(`${totalDocs} ${status === 'draft' ? 'draft(s)' : 'published post(s)'}. Latest ${docs.length}:`)
  for (const p of docs) {
    const row: Button[] =
      status === 'draft'
        ? [{ text: 'Publish', callback_data: `post:pub:${p.id}` }, { text: 'Preview', callback_data: `post:view:${p.id}` }, { text: 'Reject', callback_data: `post:rej:${p.id}` }]
        : [{ text: 'Unpublish', callback_data: `post:unpub:${p.id}` }, { text: 'Preview', callback_data: `post:view:${p.id}` }]
    await say(p.title, [row])
  }
}

async function setItemStatus(payload: Payload, postId: number, status: 'published' | 'drafted' | 'rejected', unlink = false) {
  await payload.update({
    collection: 'autopost-items',
    overrideAccess: true,
    where: { post: { equals: postId } },
    data: { status, ...(unlink ? { post: null } : {}) },
  })
}

async function onPostButton(payload: Payload, action: string, id: number) {
  const post = await payload.findByID({ collection: 'posts', id, overrideAccess: true, draft: true, depth: 0 })
  const publicUrl = `${siteUrl()}/blog/${post.slug}`

  if (action === 'view') {
    const admin = `${siteUrl()}/admin/collections/posts/${id}`
    const link = post._status === 'published' ? publicUrl : admin
    const source = post.source?.url ? `\nSource: ${post.source.url}` : ''
    return say(`${post.title}\n\n${post.excerpt || ''}\n\n${clip(post.content || '', 2500)}\n\nOpen: ${link}${source}`)
  }
  if (action === 'pub') {
    return confirm(`Publish "${post.title}"? Everyone will see it.`, async () => {
      await payload.update({ collection: 'posts', id, overrideAccess: true, draft: false, data: { _status: 'published' } })
      await setItemStatus(payload, id, 'published')
      return `Published: ${publicUrl}`
    })
  }
  if (action === 'unpub') {
    return confirm(`Unpublish "${post.title}"? It goes back to drafts.`, async () => {
      await payload.update({ collection: 'posts', id, overrideAccess: true, draft: false, data: { _status: 'draft' } })
      await setItemStatus(payload, id, 'drafted')
      return 'Unpublished.'
    })
  }
  if (action === 'rej') {
    const live = await payload.count({ collection: 'posts', overrideAccess: true, where: { and: [{ id: { equals: id } }, { _status: { equals: 'published' } }] } })
    if (live.totalDocs) return say('That post is published. Unpublish it first.')
    return confirm(`Reject and delete the draft "${post.title}"? This can't be undone.`, async () => {
      await setItemStatus(payload, id, 'rejected', true)
      await payload.delete({ collection: 'posts', id, overrideAccess: true })
      return 'Draft deleted.'
    })
  }
}

// ---------- Autopilot ----------

async function autopilot(payload: Payload) {
  const s = await payload.findGlobal({ slug: 'blog-autopilot', overrideAccess: true })
  const last = s.lastRunAt ? new Date(s.lastRunAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'never'
  await say(
    `Autopilot is ${s.enabled ? 'on' : 'off'}.\nMode: ${s.mode === 'auto' ? 'publishes on its own' : 'drafts wait for you'}.\nUp to ${s.postsPerWeek ?? 2} posts a week. Last run: ${last}.`,
    [
      [{ text: s.enabled ? 'Turn off' : 'Turn on', callback_data: 'ap:toggle' }, { text: s.mode === 'auto' ? 'Use review mode' : 'Use auto mode', callback_data: 'ap:mode' }],
      [{ text: 'Run now', callback_data: 'ap:run' }, { text: 'Sources', callback_data: 'ap:src' }],
    ],
  )
}

async function onAutopilotButton(payload: Payload, action: string, sourceId: number) {
  const update = (data: Record<string, unknown>) => payload.updateGlobal({ slug: 'blog-autopilot', overrideAccess: true, data })
  const s = await payload.findGlobal({ slug: 'blog-autopilot', overrideAccess: true })
  if (action === 'toggle') {
    const enabled = !s.enabled
    return confirm(`Turn the autopilot ${enabled ? 'on' : 'off'}?`, async () => {
      await update({ enabled })
      return `Autopilot is ${enabled ? 'on' : 'off'}.`
    })
  }
  if (action === 'mode') {
    const mode = s.mode === 'auto' ? 'review' : 'auto'
    const question = mode === 'auto' ? 'Switch to auto mode? New posts will be published without asking you.' : 'Switch to review mode? Drafts will wait for you.'
    return confirm(question, async () => {
      await update({ mode })
      return `Mode is now ${mode}.`
    })
  }
  if (action === 'run') {
    const note = s.mode === 'auto' ? 'It may publish a post.' : 'It may write a draft.'
    return confirm(`Run the autopilot now? ${note}`, async () => {
      await say('Running. This can take a few minutes.')
      // Not awaited: a run takes minutes and other commands should keep working.
      void runAutopilot(payload, { force: true })
        .then((r) => say(r.summary))
        .catch((err) => say(`The run failed: ${clip((err as Error).message, 300)}`))
        .catch(() => undefined)
    })
  }
  if (action === 'src') {
    const { docs } = await payload.find({ collection: 'blog-sources', overrideAccess: true, sort: 'name', limit: 40 })
    if (!docs.length) return say('No sources yet. Add them in the admin.')
    const keys: Keyboard = docs.map((d) => [{ text: `${d.enabled ? 'On' : 'Off'} - ${d.name}`, callback_data: `ap:s:${d.id}` }])
    return say('Sources. Tap one to switch it on or off.', keys)
  }
  if (action === 's') {
    const src = await payload.findByID({ collection: 'blog-sources', id: sourceId, overrideAccess: true })
    const enabled = !src.enabled
    return confirm(`Turn ${enabled ? 'on' : 'off'} the source "${src.name}"?`, async () => {
      await payload.update({ collection: 'blog-sources', id: sourceId, overrideAccess: true, data: { enabled } })
      return `${src.name} is ${enabled ? 'on' : 'off'}.`
    })
  }
}

// ---------- People ----------

const ownerAccount = async (payload: Payload) =>
  (await payload.find({ collection: 'users', overrideAccess: true, where: { role: { equals: 'owner' } }, limit: 1, depth: 0 })).docs[0]

async function invite(payload: Payload, args: string[]) {
  const [email = '', role = ''] = args.map((a) => a.toLowerCase())
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['writer', 'editor', 'admin'].includes(role)) {
    return say('Use: /invite email role\nRole is writer, editor or admin.')
  }
  return confirm(`Invite ${email} as ${role}?`, async () => {
    const owner = await ownerAccount(payload)
    const { url, reinvited } = await createInvite(payload, { email, role: role as Role, invitedBy: owner?.id })
    return `${reinvited ? 'New link' : 'Invite ready'} for ${email}. Send it to them, it works once for 48 hours:\n${url}`
  })
}

async function people(payload: Payload) {
  const { docs } = await payload.find({ collection: 'users', overrideAccess: true, sort: 'email', limit: 50, depth: 0 })
  if (!docs.length) return say('No accounts yet.')
  const pendingInvites: Keyboard = []
  const lines = docs.map((u) => {
    const waiting = !!u.invite?.sentAt && !u.invite?.acceptedAt
    if (waiting) pendingInvites.push([{ text: `Cancel invite: ${u.email}`, callback_data: `people:cancel:${u.id}` }])
    return `${u.email} - ${u.role}${waiting ? ' (invite pending)' : ''}`
  })
  return say(lines.join('\n'), pendingInvites)
}

// ---------- CV ----------

async function cvHelp(payload: Payload) {
  const s = await payload.findGlobal({ slug: 'site-settings', overrideAccess: true, depth: 1 })
  const current = s.resume && typeof s.resume === 'object' ? s.resume.filename : null
  return say(`${current ? `Current CV: ${current}` : 'No CV uploaded yet.'}\nSend me a PDF to replace it.`)
}

async function onDocument(payload: Payload, doc: Document) {
  const name = (doc.file_name || 'cv.pdf').replace(/[^\w.() -]+/g, '_').slice(-100)
  if (doc.mime_type !== 'application/pdf' && !/\.pdf$/i.test(name)) return say('The CV has to be a PDF.')
  if ((doc.file_size ?? 0) > MAX_PDF) return say('That file is over 20 MB, which Telegram does not let bots download.')
  return confirm(`Use "${name}" as the CV on the site?`, async () => {
    const file = await transport().call<{ file_path?: string }>('getFile', { file_id: doc.file_id })
    if (!file.file_path) throw new Error('Telegram did not return the file.')
    const data = await transport().download(file.file_path)
    if (data.subarray(0, 5).toString('latin1') !== '%PDF-') throw new Error('That file is not a real PDF.')
    const media = await payload.create({
      collection: 'media',
      overrideAccess: true,
      data: { alt: 'CV' },
      file: { data, mimetype: 'application/pdf', name, size: data.length },
    })
    await payload.updateGlobal({ slug: 'site-settings', overrideAccess: true, data: { resume: media.id } })
    return 'The CV is updated.'
  })
}

// ---------- Stats and settings ----------

async function stats(payload: Payload) {
  const count = (collection: 'messages' | 'posts' | 'projects', where?: Record<string, unknown>) =>
    payload.count({ collection, overrideAccess: true, where: where as never }).then((r) => r.totalDocs)
  const [messages, unread, drafts, published, projects] = await Promise.all([
    count('messages', { status: { not_equals: 'spam' } }),
    count('messages', { status: { equals: 'new' } }),
    count('posts', { _status: { equals: 'draft' } }),
    count('posts', { _status: { equals: 'published' } }),
    count('projects'),
  ])
  return say(`Messages: ${messages} (${unread} new)\nDrafts: ${drafts}\nPublished posts: ${published}\nProjects: ${projects}`)
}

async function settings(payload: Payload) {
  const s = await payload.findGlobal({ slug: 'blog-autopilot', overrideAccess: true })
  return say(
    [
      `Autopilot: ${s.enabled ? 'on' : 'off'}, ${s.mode} mode`,
      `Posts a week: ${s.postsPerWeek ?? 2}`,
      `Checks every ${s.checkEveryHours ?? 6} hours`,
      `Writer: ${s.writerModel}`,
      `Judge: ${s.judgeModel}`,
      `Replies by email: ${smtpConfigured() ? 'set up' : 'not set up'}`,
      '',
      `Change the rest in the admin: ${siteUrl()}/admin/globals/blog-autopilot`,
    ].join('\n'),
  )
}
