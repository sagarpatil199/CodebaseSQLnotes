// Shared content types — used by the build script (scripts/build-content.ts) and the app.

export type DbKey = 'postgres' | 'sqlserver' | 'oracle' | 'sqlite'
export type Difficulty = 'beginner' | 'intermediate' | 'advanced'
export type CalloutVariant = 'note' | 'tip' | 'warning' | 'important' | 'definition' | 'example'

export type Block =
  | { type: 'heading'; level: 2 | 3; id: string; text: string }
  | { type: 'paragraph'; html: string }
  | { type: 'list'; ordered: boolean; start?: number; items: string[] }
  | { type: 'table'; header: string[]; rows: string[][]; variant?: 'output' | 'compare' }
  | { type: 'code'; lang: string; code: string; db?: DbKey; title?: string }
  | { type: 'codeTabs'; tabs: { db: DbKey; code: string; lang: string; title?: string }[] }
  | { type: 'runnable'; sql: string; title?: string; dataset: string }
  | { type: 'callout'; variant: CalloutVariant; title?: string; blocks: Block[] }
  | { type: 'advanced'; title: string; blocks: Block[] }
  | { type: 'qa'; question: string; blocks: Block[] }
  | { type: 'diagram'; name: string; props: Record<string, unknown> }
  | { type: 'divider' }

export interface TopicMeta {
  id: string // category/module/topic
  slug: string
  categoryId: string
  moduleId: string
  title: string
  summary: string
  difficulty: Difficulty
  minutes: number
  order: number
  tags: string[]
  hasVisual: boolean
  hasRunnable: boolean
  interviewCount: number
}

export interface Topic extends TopicMeta {
  blocks: Block[]
  toc: { id: string; text: string }[]
  takeaways: string[]
  related: string[]
}

export interface ModuleInfo {
  id: string // category/module
  slug: string
  categoryId: string
  title: string
  order: number
  description: string
  icon: string
  difficulty: Difficulty
  topicIds: string[]
}

export interface Category {
  id: string
  title: string
  description: string
  icon: string
  accent: string
  moduleIds: string[]
}

export interface SearchDoc {
  kind: 'topic' | 'glossary' | 'practice'
  id: string
  title: string
  subtitle: string
  text: string
  href: string
  tags: string[]
}

export interface ContentBundle {
  generatedAt: string
  categories: Category[]
  modules: ModuleInfo[]
  topics: TopicMeta[]
  search: SearchDoc[]
  problems: string[]
}
