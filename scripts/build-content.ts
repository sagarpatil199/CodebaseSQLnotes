/**
 * Content pipeline: content/**  →  src/generated/*.json
 *
 *   content/categories.json                 categories (order = array order)
 *   content/<category>/<NN-module>/_module.json
 *   content/<category>/<NN-module>/<NN-topic>.md   (frontmatter + markdown body)
 *   content/glossary.json
 *   content/practice/{quizzes,challenges,assignments}.json
 *
 * Every file is validated. An invalid topic is skipped (and reported) so it cannot break the
 * site; `npm run validate` fails with a non-zero exit code when any problem is found.
 */
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { marked, type Token, type Tokens } from 'marked'
import { z } from 'zod'
import type { Block, Category, ContentBundle, DbKey, ModuleInfo, SearchDoc, Topic, TopicMeta } from '../src/content/types.ts'
import { DIAGRAM_NAMES } from '../src/content/diagram-names.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const CONTENT = path.join(ROOT, 'content')
const OUT = path.join(ROOT, 'src', 'generated')
const CHECK_ONLY = process.argv.includes('--check')

const problems: string[] = []
const warn = (file: string, msg: string) => problems.push(`${path.relative(ROOT, file)}: ${msg}`)

// ---------------------------------------------------------------- schemas
const CategorySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(2),
  description: z.string().min(10),
  icon: z.string(),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
})
const ModuleSchema = z.object({
  title: z.string().min(2),
  order: z.number().int(),
  description: z.string().min(10),
  icon: z.string(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  introMarkdown: z.string().optional(),
})
const FrontmatterSchema = z.object({
  title: z.string().min(2),
  order: z.number().int(),
  summary: z.string().min(10).max(220),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  minutes: z.number().int().positive(),
  tags: z.array(z.string()).default([]),
  takeaways: z.array(z.string()).default([]),
  related: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
})
const GlossarySchema = z.array(z.object({
  term: z.string(),
  definition: z.string().min(10),
  category: z.string(),
  related: z.array(z.string()).default([]),
  topic: z.string().optional(),
}))
const QuizSchema = z.array(z.object({
  id: z.string(),
  module: z.string(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  question: z.string(),
  code: z.string().optional(),
  options: z.array(z.string()).min(2),
  answer: z.number().int().nonnegative(),
  explanation: z.string(),
}).refine((q) => q.answer < q.options.length, { message: 'answer index out of range' }))
const ChallengeSchema = z.array(z.object({
  id: z.string(),
  title: z.string(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  module: z.string(),
  dataset: z.string(),
  prompt: z.string(),
  tables: z.array(z.string()),
  starter: z.string(),
  solution: z.string(),
  orderMatters: z.boolean().default(false),
  hints: z.array(z.string()).default([]),
  explanation: z.string(),
  topic: z.string().optional(),
}))
const AssignmentSchema = z.array(z.object({
  id: z.string(),
  title: z.string(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  scenario: z.string(),
  deliverables: z.array(z.string()).min(1),
  checklist: z.array(z.string()).min(1),
  topics: z.array(z.string()).default([]),
}))

// ---------------------------------------------------------------- helpers
const stripPrefix = (s: string) => s.replace(/^\d+-/, '')
const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-')
const inline = (s: string) => marked.parseInline(s, { async: false }) as string
const plain = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')

function parseInfo(info: string) {
  const [lang = 'text', ...rest] = info.trim().split(/\s+/)
  const attrs: Record<string, string | true> = {}
  const re = /(\w+)(?:=("([^"]*)"|\S+))?/g
  let m: RegExpExecArray | null
  const restStr = info.trim().slice(lang.length)
  while ((m = re.exec(restStr))) attrs[m[1]] = m[3] ?? m[2] ?? true
  void rest
  return { lang, attrs }
}

const DBS: DbKey[] = ['postgres', 'sqlserver', 'oracle', 'sqlite']

// ---------------------------------------------------------------- markdown → blocks
function parseBody(md: string, file: string, ids: Set<string>): Block[] {
  const lines = md.split('\n')
  const blocks: Block[] = []
  let buf: string[] = []
  const flush = () => {
    if (buf.length) blocks.push(...tokensToBlocks(marked.lexer(buf.join('\n')), file, ids))
    buf = []
  }
  let i = 0
  let inFence = false
  while (i < lines.length) {
    const line = lines[i]
    if (line.startsWith('```')) inFence = !inFence
    const open = !inFence && line.match(/^:::(\w+)\s*(.*)$/)
    if (open) {
      flush()
      // find matching close (nesting-aware, fence-aware)
      let depth = 1, j = i + 1, fence = false
      while (j < lines.length) {
        if (lines[j].startsWith('```')) fence = !fence
        if (!fence) {
          if (/^:::\w+/.test(lines[j])) depth++
          else if (lines[j].trim() === ':::') { depth--; if (depth === 0) break }
        }
        j++
      }
      if (j >= lines.length) warn(file, `unclosed :::${open[1]} directive`)
      const inner = lines.slice(i + 1, j).join('\n')
      const name = open[1], arg = open[2].trim()
      const children = parseBody(inner, file, ids)
      if (['note', 'tip', 'warning', 'important', 'definition', 'example'].includes(name))
        blocks.push({ type: 'callout', variant: name as never, title: arg || undefined, blocks: children })
      else if (name === 'output') {
        for (const c of children) blocks.push(c.type === 'table' ? { ...c, variant: 'output' } : c)
      } else if (name === 'compare') {
        for (const c of children) blocks.push(c.type === 'table' ? { ...c, variant: 'compare' } : c)
      } else if (name === 'qa') blocks.push({ type: 'qa', question: inline(arg), blocks: children })
      else if (name === 'advanced') blocks.push({ type: 'advanced', title: arg || 'Advanced', blocks: children })
      else warn(file, `unknown directive :::${name}`)
      i = j + 1
      continue
    }
    buf.push(line)
    i++
  }
  flush()
  return groupTabs(blocks)
}

function groupTabs(blocks: Block[]): Block[] {
  const out: Block[] = []
  for (const b of blocks) {
    const prev = out[out.length - 1]
    if (b.type === 'code' && b.db) {
      if (prev?.type === 'codeTabs' && !prev.tabs.some((t) => t.db === b.db)) {
        prev.tabs.push({ db: b.db, code: b.code, lang: b.lang, title: b.title })
        continue
      }
      if (prev?.type === 'code' && prev.db && prev.db !== b.db) {
        out[out.length - 1] = { type: 'codeTabs', tabs: [
          { db: prev.db, code: prev.code, lang: prev.lang, title: prev.title },
          { db: b.db, code: b.code, lang: b.lang, title: b.title },
        ] }
        continue
      }
    }
    out.push(b)
  }
  return out
}

function tokensToBlocks(tokens: Token[], file: string, ids: Set<string>): Block[] {
  const out: Block[] = []
  for (const t of tokens) {
    switch (t.type) {
      case 'space': break
      case 'heading': {
        const h = t as Tokens.Heading
        const text = plain(inline(h.text))
        let id = slugify(text) || 'section'
        let n = 2
        while (ids.has(id)) id = `${slugify(text)}-${n++}`
        ids.add(id)
        out.push({ type: 'heading', level: h.depth <= 2 ? 2 : 3, id, text })
        break
      }
      case 'paragraph': out.push({ type: 'paragraph', html: inline((t as Tokens.Paragraph).text) }); break
      case 'list': {
        const l = t as Tokens.List
        out.push({ type: 'list', ordered: l.ordered, start: typeof l.start === 'number' ? l.start : undefined, items: l.items.map((it) => inline(it.text)) })
        break
      }
      case 'table': {
        const tb = t as Tokens.Table
        out.push({ type: 'table', header: tb.header.map((c) => inline(c.text)), rows: tb.rows.map((r) => r.map((c) => inline(c.text))) })
        break
      }
      case 'code': {
        const c = t as Tokens.Code
        const { lang, attrs } = parseInfo(c.lang ?? '')
        if (lang === 'diagram') {
          try {
            const d = JSON.parse(c.text)
            if (!(DIAGRAM_NAMES as readonly string[]).includes(d.name)) { warn(file, `unknown diagram "${d.name}"`); break }
            out.push({ type: 'diagram', name: d.name, props: d.props ?? {} })
          } catch { warn(file, 'invalid JSON in diagram block') }
          break
        }
        if (attrs.runnable) { out.push({ type: 'runnable', sql: c.text, title: typeof attrs.title === 'string' ? attrs.title : undefined, dataset: typeof attrs.dataset === 'string' ? attrs.dataset : 'company' }); break }
        const db = typeof attrs.db === 'string' ? (attrs.db as DbKey) : undefined
        if (db && !DBS.includes(db)) warn(file, `unknown db "${db}"`)
        out.push({ type: 'code', lang, code: c.text, db, title: typeof attrs.title === 'string' ? attrs.title : undefined })
        break
      }
      case 'blockquote': out.push({ type: 'callout', variant: 'note', blocks: tokensToBlocks((t as Tokens.Blockquote).tokens, file, ids) }); break
      case 'hr': out.push({ type: 'divider' }); break
      case 'html': out.push({ type: 'paragraph', html: t.raw }); break
      default: warn(file, `unsupported markdown token "${t.type}"`)
    }
  }
  return out
}

function textOf(blocks: Block[]): string {
  return blocks.map((b) => {
    switch (b.type) {
      case 'heading': return b.text
      case 'paragraph': return plain(b.html)
      case 'list': return b.items.map(plain).join(' ')
      case 'table': return [...b.header, ...b.rows.flat()].map(plain).join(' ')
      case 'callout': case 'advanced': return textOf(b.blocks)
      case 'qa': return plain(b.question) + ' ' + textOf(b.blocks)
      default: return ''
    }
  }).join(' ').replace(/\s+/g, ' ')
}

function readJson<T>(file: string, schema: z.ZodType<T>): T | null {
  try {
    const r = schema.safeParse(JSON.parse(fs.readFileSync(file, 'utf8')))
    if (!r.success) { warn(file, r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')); return null }
    return r.data
  } catch (e) { warn(file, `cannot read JSON (${(e as Error).message})`); return null }
}

// ---------------------------------------------------------------- build
const categories: Category[] = []
const modules: ModuleInfo[] = []
const topicsMeta: TopicMeta[] = []
const fullTopics: Topic[] = []
const search: SearchDoc[] = []

const catList = readJson(path.join(CONTENT, 'categories.json'), z.array(CategorySchema)) ?? []
for (const cat of catList) {
  const catDir = path.join(CONTENT, cat.id)
  if (!fs.existsSync(catDir)) { warn(catDir, 'category folder missing'); continue }
  const category: Category = { ...cat, moduleIds: [] }
  const modDirs = fs.readdirSync(catDir).filter((d) => fs.statSync(path.join(catDir, d)).isDirectory()).sort()
  for (const md of modDirs) {
    const mdir = path.join(catDir, md)
    const mm = readJson(path.join(mdir, '_module.json'), ModuleSchema)
    if (!mm) continue
    const modSlug = stripPrefix(md)
    const mod: ModuleInfo = { id: `${cat.id}/${modSlug}`, slug: modSlug, categoryId: cat.id, title: mm.title, order: mm.order, description: mm.description, icon: mm.icon, difficulty: mm.difficulty, topicIds: [] }
    const files = fs.readdirSync(mdir).filter((f) => f.endsWith('.md')).sort()
    const tlist: Topic[] = []
    for (const f of files) {
      const file = path.join(mdir, f)
      const { data, content } = matter(fs.readFileSync(file, 'utf8'))
      const fm = FrontmatterSchema.safeParse(data)
      if (!fm.success) { warn(file, 'invalid frontmatter — topic skipped: ' + fm.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')); continue }
      if (fm.data.draft) continue
      if (content.trim().length < 40) { warn(file, 'topic body is empty — topic skipped'); continue }
      const before = problems.length
      const ids = new Set<string>()
      const blocks = parseBody(content, file, ids)
      if (problems.length > before) warn(file, 'rendered with warnings (see above)')
      const slug = stripPrefix(f.replace(/\.md$/, ''))
      const id = `${mod.id}/${slug}`
      const t: Topic = {
        id, slug, categoryId: cat.id, moduleId: mod.id,
        title: fm.data.title, summary: fm.data.summary, difficulty: fm.data.difficulty, minutes: fm.data.minutes,
        order: fm.data.order, tags: fm.data.tags,
        hasVisual: blocks.some(function has(b): boolean { return b.type === 'diagram' || ((b.type === 'callout' || b.type === 'advanced' || b.type === 'qa') && b.blocks.some(has)) }),
        hasRunnable: JSON.stringify(blocks).includes('"type":"runnable"'),
        interviewCount: blocks.filter((b) => b.type === 'qa').length,
        blocks,
        toc: blocks.filter((b): b is Extract<Block, { type: 'heading' }> => b.type === 'heading' && b.level === 2).map((b) => ({ id: b.id, text: b.text })),
        takeaways: fm.data.takeaways, related: fm.data.related,
      }
      tlist.push(t)
    }
    tlist.sort((a, b) => a.order - b.order)
    for (const t of tlist) {
      mod.topicIds.push(t.id)
      fullTopics.push(t)
      const { blocks, toc, takeaways, related, ...meta } = t
      void takeaways; void related
      topicsMeta.push(meta)
      search.push({ kind: 'topic', id: t.id, title: t.title, subtitle: `${mod.title} · ${t.summary}`, text: (toc.map((x) => x.text).join(' · ') + ' ' + textOf(blocks)).slice(0, 4000), href: `/learn/${t.id}`, tags: t.tags })
    }
    if (mod.topicIds.length) { modules.push(mod); category.moduleIds.push(mod.id) }
  }
  modules.sort((a, b) => a.order - b.order)
  category.moduleIds.sort((a, b) => modules.findIndex((m) => m.id === a) - modules.findIndex((m) => m.id === b))
  if (category.moduleIds.length) categories.push(category)
}

// related-topic references must exist
const topicIds = new Set(topicsMeta.map((t) => t.id))
for (const t of fullTopics) {
  t.related = t.related.filter((r) => topicIds.has(r) || (warn(`content/${t.id}`, `related topic not found: ${r}`), false))
}

// glossary & practice
const glossary = readJson(path.join(CONTENT, 'glossary.json'), GlossarySchema) ?? []
for (const g of glossary) {
  if (g.topic && !topicIds.has(g.topic)) warn('content/glossary.json', `term "${g.term}" links to missing topic ${g.topic}`)
  search.push({ kind: 'glossary', id: slugify(g.term), title: g.term, subtitle: `Glossary · ${g.category}`, text: g.definition, href: `/glossary#${slugify(g.term)}`, tags: g.related })
}
const quizzes = readJson(path.join(CONTENT, 'practice', 'quizzes.json'), QuizSchema) ?? []
const challenges = readJson(path.join(CONTENT, 'practice', 'challenges.json'), ChallengeSchema) ?? []
const assignments = readJson(path.join(CONTENT, 'practice', 'assignments.json'), AssignmentSchema) ?? []
for (const c of challenges) {
  if (c.topic && !topicIds.has(c.topic)) warn('content/practice/challenges.json', `challenge ${c.id} links to missing topic ${c.topic}`)
  search.push({ kind: 'practice', id: c.id, title: c.title, subtitle: `SQL challenge · ${c.difficulty}`, text: c.prompt, href: `/practice/challenge/${c.id}`, tags: [] })
}
for (const a of assignments) for (const tp of a.topics) if (!topicIds.has(tp)) warn('content/practice/assignments.json', `assignment ${a.id} links to missing topic ${tp}`)

// ---------------------------------------------------------------- output
if (problems.length) {
  console.warn(`\n⚠ ${problems.length} content problem(s):`)
  for (const p of problems) console.warn('  - ' + p)
}
console.log(`✓ ${categories.length} categories · ${modules.length} modules · ${topicsMeta.length} topics · ${glossary.length} glossary terms · ${quizzes.length} quiz questions · ${challenges.length} challenges · ${assignments.length} assignments`)

if (CHECK_ONLY) process.exit(problems.length ? 1 : 0)

fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(path.join(OUT, 'topics'), { recursive: true })
const bundle: ContentBundle = { generatedAt: new Date().toISOString(), categories, modules, topics: topicsMeta, search, problems }
fs.writeFileSync(path.join(OUT, 'content.json'), JSON.stringify(bundle))
for (const t of fullTopics) fs.writeFileSync(path.join(OUT, 'topics', t.id.replace(/\//g, '__') + '.json'), JSON.stringify(t))
fs.writeFileSync(path.join(OUT, 'glossary.json'), JSON.stringify(glossary))
fs.writeFileSync(path.join(OUT, 'practice.json'), JSON.stringify({ quizzes, challenges, assignments }))
