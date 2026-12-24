/**
 * Sample content for working on the admin locally: pnpm payload run scripts/seed-dev.ts
 * Refuses to run against anything that isn't a local database.
 */
import config from '@payload-config'
import { getPayload } from 'payload'
import { createInvite } from '../cms/invites'

if (!/@(127\.0\.0\.1|localhost)[:/]/.test(process.env.DATABASE_URL || '')) throw new Error('seed-dev is for local databases only')

const payload = await getPayload({ config })
const { totalDocs } = await payload.count({ collection: 'posts' })
if (!totalDocs) {
  const owner = (await payload.find({ collection: 'users', where: { role: { equals: 'owner' } }, limit: 1 })).docs[0]
  const rag = await payload.create({ collection: 'tags', data: { name: 'RAG', slug: 'rag' } })
  const llm = await payload.create({ collection: 'tags', data: { name: 'LLMs', slug: 'llms' } })
  const source = await payload.create({ collection: 'blog-sources', data: { name: 'Sample feed', url: 'https://example.test/feed.xml' } })
  const body = [
    'A support bot is only useful if people can check what it says. This sample post shows how the editor handles headings, links and code.',
    '## Start with the sources',
    'Index the documents people already trust, and keep the address of every chunk. See [an older post](/blog/sample-published-one) for the idea.',
    '```ts\nconst hits = await index.search(question, { limit: 5 })\n```',
    '## Cite, or say nothing',
    'When retrieval finds nothing good enough, the bot says so.',
  ].join('\n\n')

  for (const [title, slug] of [['Sample published one', 'sample-published-one'], ['Sample published two', 'sample-published-two']]) {
    await payload.create({ collection: 'posts', data: { title: title!, slug: slug!, content: body, author: owner?.id, tags: [rag.id], _status: 'published' } })
  }
  const found = await payload.create({ collection: 'autopost-items', data: { title: 'Sample feed item', url: 'https://example.test/one', source: source.id, status: 'drafted' } })
  const draft = await payload.create({
    collection: 'posts',
    draft: true,
    data: {
      title: "How I'd build a support bot that cites its sources",
      slug: 'support-bot-sources',
      excerpt: 'Retrieval, citations and knowing when to stay quiet.',
      content: body,
      author: owner?.id,
      tags: [rag.id, llm.id],
      readTime: '6 min read',
      source: { url: found.url, name: 'Sample feed', item: found.id },
      meta: { title: "How I'd build a support bot that cites its sources", description: 'Retrieval, citations and knowing when to stay quiet.' },
      _status: 'draft',
    },
  })
  await payload.update({ collection: 'autopost-items', id: found.id, data: { post: draft.id } })
  await payload.create({ collection: 'posts', draft: true, data: { title: 'Notes on small models (sample draft)', slug: 'small-models', content: body, author: owner?.id, _status: 'draft' } })
  await payload.create({ collection: 'autopost-items', data: { title: 'A sample item being written', url: 'https://example.test/two', source: source.id, status: 'writing' } })

  const messages = [
    ['Sample Sender', 'sender@example.test', 'A job or role', 'Hello, we are hiring for an AI engineer and your retrieval work looks relevant. Would you be open to a short call next week? More at https://example.test/job', 'new'],
    ['Another Person', 'another@example.test', 'A project', 'We have a support inbox that could use a bot with citations. Is this something you take on?', 'new'],
    ['Third Visitor', 'third@example.test', 'Just saying hello', 'Nice site. The post about citations was useful.', 'read'],
  ] as const
  for (const [name, email, topic, message, status] of messages) {
    await payload.create({ collection: 'messages', data: { name, email, topic, message, status, subject: topic } })
  }
  if (owner) {
    const { url } = await createInvite(payload, { email: 'writer@example.test', role: 'writer', name: 'Sample Writer', invitedBy: owner.id })
    console.log('Sample writer invite:', url)
  }
}
console.log('Seeded.')
process.exit(0)
