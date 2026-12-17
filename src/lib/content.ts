import bundleJson from '../generated/content.json'
import type { Category, ContentBundle, ModuleInfo, Topic, TopicMeta } from '../content/types'

export const bundle = bundleJson as unknown as ContentBundle

const topicById = new Map(bundle.topics.map((t) => [t.id, t]))
const moduleById = new Map(bundle.modules.map((m) => [m.id, m]))
const categoryById = new Map(bundle.categories.map((c) => [c.id, c]))

export const getTopicMeta = (id: string): TopicMeta | undefined => topicById.get(id)
export const getModule = (id: string): ModuleInfo | undefined => moduleById.get(id)
export const getCategory = (id: string): Category | undefined => categoryById.get(id)
export const topicsOf = (moduleId: string): TopicMeta[] =>
  (moduleById.get(moduleId)?.topicIds ?? []).map((id) => topicById.get(id)!).filter(Boolean)
export const modulesOf = (categoryId: string): ModuleInfo[] =>
  (categoryById.get(categoryId)?.moduleIds ?? []).map((id) => moduleById.get(id)!).filter(Boolean)

/** Topics in reading order across the whole site (category → module → topic). */
export const orderedTopics: TopicMeta[] = bundle.categories.flatMap((c) =>
  modulesOf(c.id).flatMap((m) => topicsOf(m.id)),
)

export function neighbours(id: string) {
  const i = orderedTopics.findIndex((t) => t.id === id)
  return { prev: i > 0 ? orderedTopics[i - 1] : undefined, next: i >= 0 && i < orderedTopics.length - 1 ? orderedTopics[i + 1] : undefined }
}

// Topic bodies are code-split: each topic is a separate JSON chunk loaded on demand.
const loaders = import.meta.glob<Topic>('../generated/topics/*.json', { import: 'default' })
const cache = new Map<string, Topic>()

export async function loadTopic(id: string): Promise<Topic | undefined> {
  if (cache.has(id)) return cache.get(id)
  const key = `../generated/topics/${id.replace(/\//g, '__')}.json`
  const load = loaders[key]
  if (!load) return undefined
  const t = await load()
  cache.set(id, t)
  return t
}

export const topicHref = (id: string) => `/learn/${id}`

export interface GlossaryTerm { term: string; definition: string; category: string; related: string[]; topic?: string }
export interface Quiz { id: string; module: string; difficulty: string; question: string; code?: string; options: string[]; answer: number; explanation: string }
export interface Challenge {
  id: string; title: string; difficulty: 'beginner' | 'intermediate' | 'advanced'; module: string; dataset: string; prompt: string
  tables: string[]; starter: string; solution: string; orderMatters: boolean; hints: string[]; explanation: string; topic?: string
}
export interface Assignment { id: string; title: string; difficulty: 'beginner' | 'intermediate' | 'advanced'; scenario: string; deliverables: string[]; checklist: string[]; topics: string[] }
export interface PracticeBundle { quizzes: Quiz[]; challenges: Challenge[]; assignments: Assignment[] }

export const loadGlossary = () => import('../generated/glossary.json').then((m) => m.default as GlossaryTerm[])
export const loadPractice = () => import('../generated/practice.json').then((m) => m.default as unknown as PracticeBundle)

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-')
