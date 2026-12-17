import { Link } from 'react-router-dom'
import { Bookmark, CheckCircle2, Circle, Clock, MessageSquareText, Play, Sparkles } from 'lucide-react'
import type { TopicMeta } from '../../content/types'
import { topicHref } from '../../lib/content'
import { useBookmarks, useCompleted } from '../../lib/progress'
import { DifficultyBadge, cx } from './primitives'

export function TopicFeatures({ t }: { t: TopicMeta }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-3">
      <span className="flex items-center gap-1"><Clock size={12} /> {t.minutes} min</span>
      {t.hasVisual && <span className="flex items-center gap-1 text-violet-ink"><Sparkles size={12} /> Interactive</span>}
      {t.hasRunnable && <span className="flex items-center gap-1 text-accent-ink"><Play size={11} /> Try it</span>}
      {t.interviewCount > 0 && <span className="flex items-center gap-1"><MessageSquareText size={12} /> {t.interviewCount} interview Qs</span>}
    </span>
  )
}

export function TopicRow({ t, index }: { t: TopicMeta; index: number }) {
  const { isDone, toggle: toggleDone } = useCompleted()
  const { isBookmarked, toggle } = useBookmarks()
  const done = isDone(t.id)
  return (
    <div className="group relative flex items-start gap-4 rounded-xl border border-transparent px-3 py-3.5 transition hover:border-line hover:bg-surface hover:shadow-soft sm:px-4">
      <button
        onClick={() => toggleDone(t.id)}
        aria-label={done ? `Mark "${t.title}" as not completed` : `Mark "${t.title}" as completed`}
        className={cx('relative z-10 mt-0.5 shrink-0 transition', done ? 'text-accent' : 'text-ink-3/50 hover:text-ink-3')}
      >
        {done ? <CheckCircle2 size={20} /> : <Circle size={20} />}
      </button>
      <div className="min-w-0 flex-1">
        <Link to={topicHref(t.id)} className="after:absolute after:inset-0">
          <span className="mono mr-2 text-[12px] text-ink-3">{String(index).padStart(2, '0')}</span>
          <span className={cx('text-[15px] font-semibold', done ? 'text-ink-2' : 'text-ink')}>{t.title}</span>
        </Link>
        <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-ink-3">{t.summary}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3"><DifficultyBadge level={t.difficulty} /><TopicFeatures t={t} /></div>
      </div>
      <button
        onClick={() => toggle(t.id)}
        aria-label={isBookmarked(t.id) ? `Remove bookmark from "${t.title}"` : `Bookmark "${t.title}"`}
        className={cx('relative z-10 mt-0.5 rounded-lg p-1.5 transition', isBookmarked(t.id) ? 'text-amber' : 'text-ink-3/40 opacity-0 hover:text-ink-3 group-hover:opacity-100 focus:opacity-100')}
      >
        <Bookmark size={17} fill={isBookmarked(t.id) ? 'currentColor' : 'none'} />
      </button>
    </div>
  )
}
