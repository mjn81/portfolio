import { Readability } from '@mozilla/readability'
import { parseHTML } from 'linkedom'

import { fetchText } from './http'

export type Article = { title: string; text: string }

export function readArticle(html: string): Article | null {
  const { document } = parseHTML(html)
  const parsed = new Readability(document as never).parse()
  const text = parsed?.textContent?.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim()
  return text ? { title: parsed!.title?.trim() || '', text } : null
}

export async function extractArticle(url: string): Promise<Article> {
  const { text: html } = await fetchText(url)
  const article = readArticle(html)
  if (!article || article.text.length < 600) throw new Error('Could not read enough article text from the page.')
  return { title: article.title, text: article.text.slice(0, 14_000) }
}
