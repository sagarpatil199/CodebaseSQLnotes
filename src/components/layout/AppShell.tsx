import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { BookOpenText, Home, Library, Menu, Moon, Search, Sun, Swords, X } from 'lucide-react'
import { SearchPalette } from './SearchPalette'
import { useTheme } from '../../lib/theme'
import { useHotkey, isTyping } from '../../lib/useHotkey'
import { IconButton, Kbd, cx } from '../ui/primitives'

const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/practice', label: 'Practice', icon: Swords },
  { to: '/glossary', label: 'Glossary', icon: BookOpenText },
]

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="CodeBase home">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-[10px] bg-accent text-white shadow-soft dark:text-[#06201c]">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <ellipse cx="12" cy="6" rx="7" ry="2.6" /><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" /><path d="M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6" opacity=".55" />
        </svg>
      </span>
      <span className="text-[16px] font-[680] tracking-[-0.02em] text-ink">Code<span className="text-accent">Base</span></span>
    </Link>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, toggle } = useTheme()
  const [search, setSearch] = useState(false)
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  useEffect(() => setMenu(false), [loc.pathname])
  useHotkey((e) => (e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !isTyping(e)), (e) => { e.preventDefault(); setSearch(true) })
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-bg">Skip to content</a>
      <header className="sticky top-0 z-50 border-b border-line/80 bg-bg/80 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/70">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6">
          <IconButton label="Open menu" className="md:hidden" onClick={() => setMenu(true)}><Menu size={19} /></IconButton>
          <Logo />
          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cx('relative rounded-lg px-3 py-2 text-[13.5px] font-medium transition', isActive ? 'text-ink' : 'text-ink-3 hover:text-ink')}>
                {({ isActive }) => (<>{n.label}{isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-lg bg-surface-2 ring-1 ring-line" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}</>)}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <button onClick={() => setSearch(true)} className="hidden h-9 w-64 items-center gap-2.5 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink-3 shadow-soft transition hover:border-line-strong sm:flex" aria-label="Search">
              <Search size={15} /> Search lessons…
              <span className="ml-auto flex gap-0.5"><Kbd>{isMac ? '⌘' : 'Ctrl'}</Kbd><Kbd>K</Kbd></span>
            </button>
            <IconButton label="Search" className="sm:hidden" onClick={() => setSearch(true)}><Search size={18} /></IconButton>
            <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggle}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={theme} initial={{ rotate: -40, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 40, opacity: 0 }} transition={{ duration: 0.18 }}>
                  {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </motion.span>
              </AnimatePresence>
            </IconButton>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-[70] md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/30" onClick={() => setMenu(false)} />
            <motion.nav initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', stiffness: 420, damping: 40 }} className="absolute inset-y-0 left-0 w-72 border-r border-line bg-surface p-4" aria-label="Main">
              <div className="mb-6 flex items-center justify-between"><Logo /><IconButton label="Close menu" onClick={() => setMenu(false)}><X size={18} /></IconButton></div>
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cx('mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium', isActive ? 'bg-surface-2 text-ink' : 'text-ink-2')}>
                  <n.icon size={18} /> {n.label}
                </NavLink>
              ))}
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchPalette open={search} onClose={() => setSearch(false)} />
      <main id="main">{children}</main>
    </div>
  )
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-6 py-10 text-[13px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3"><Logo /><span className="hidden sm:inline">· SQL for PostgreSQL, SQL Server and Oracle</span></div>
        <div>Your progress, bookmarks and theme are saved in this browser only.</div>
      </div>
    </footer>
  )
}
