import { useStored } from './storage'

export interface RecentItem { id: string; at: number }
export interface QuizResult { correct: number; total: number; at: number }

export function useCompleted() {
  const [completed, setCompleted] = useStored<string[]>('completed', [])
  const toggle = (id: string) =>
    setCompleted((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const mark = (id: string) => setCompleted((prev) => (prev.includes(id) ? prev : [...prev, id]))
  return { completed, isDone: (id: string) => completed.includes(id), toggle, mark }
}

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useStored<string[]>('bookmarks', [])
  const toggle = (id: string) =>
    setBookmarks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]))
  return { bookmarks, isBookmarked: (id: string) => bookmarks.includes(id), toggle }
}

export function useRecent() {
  const [recent, setRecent] = useStored<RecentItem[]>('recent', [])
  const visit = (id: string) =>
    setRecent((prev) => [{ id, at: Date.now() }, ...prev.filter((r) => r.id !== id)].slice(0, 12))
  return { recent, visit }
}

export function useChallengeProgress() {
  const [solved, setSolved] = useStored<string[]>('challenges-solved', [])
  const markSolved = (id: string) => setSolved((p) => (p.includes(id) ? p : [...p, id]))
  return { solved, markSolved, isSolved: (id: string) => solved.includes(id) }
}

export function useQuizResults() {
  return useStored<Record<string, QuizResult>>('quiz-results', {})
}

export function useAssignmentChecks() {
  return useStored<Record<string, number[]>>('assignment-checks', {})
}

export function useReadingPositions() {
  return useStored<Record<string, number>>('reading-pos', {})
}
