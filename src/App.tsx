import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Contrast,
  Menu,
  Moon,
  Settings2,
  Sun,
  Type,
  X,
} from 'lucide-react'
import type { DashboardTab } from './components/DashboardHome'
import { DashboardHome } from './components/DashboardHome'
import { StoryHome } from './components/story/StoryHome'
import { Preloader } from './components/Preloader'

const AmbientField = lazy(() => import('./components/three/AmbientField'))
const TILT_TARGETS = '.field-sheet, .note-section, .quiz-paper, .answer, .preset, .swatch, .story-index li button, .signal-console, .transport, .lab-choices button'
const canAmbient = () =>
  typeof window.WebGL2RenderingContext !== 'undefined' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
import { LogicGateLab } from './components/LogicGateLab'
import { PathfindingLab } from './components/PathfindingLab'
import { QuizChallenge } from './components/QuizChallenge'
import { SortingLab } from './components/SortingLab'

const tabs = [
  { id: 'home', label: 'Beranda' },
  { id: 'kisah', label: 'Kisah' },
  { id: 'sorting', label: 'Sorting' },
  { id: 'pathfinding', label: 'Pathfinding' },
  { id: 'logic', label: 'Logika' },
  { id: 'quiz', label: 'Kuis' },
] as const

type Route = DashboardTab | 'kisah'

function tabFromUrl(): Route {
  return (
    tabs.find((item) => item.id === window.location.hash.slice(1))?.id ?? 'home'
  )
}

function readPreference(name:string, fallback:boolean) {
  try {
    const value=localStorage.getItem('algovis.display.'+name)
    return value === null ? fallback : value === 'true'
  } catch {return fallback}
}

export function App() {
  const [tab, setTab] = useState<Route>(tabFromUrl)
  const [loaded, setLoaded] = useState(false)
  // Kartu-kartu sedikit miring mengikuti kursor (3D), kembali tegak saat ditinggal.
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce), (pointer: coarse)').matches) return
    let current: HTMLElement | null = null
    const root = document.documentElement
    const move = (e: PointerEvent) => {
      root.style.setProperty('--mx', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3))
      root.style.setProperty('--my', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3))
      const el = (e.target as Element | null)?.closest?.(TILT_TARGETS) as HTMLElement | null
      if (current && current !== el) {
        current.style.removeProperty('--rx')
        current.style.removeProperty('--ry')
        current.classList.remove('is-tilting')
      }
      current = el
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      const strength = r.width > 500 ? 2 : 6
      el.classList.add('is-tilting')
      el.style.setProperty('--rx', (-y * strength).toFixed(2) + 'deg')
      el.style.setProperty('--ry', (x * strength).toFixed(2) + 'deg')
    }
    document.addEventListener('pointermove', move, { passive: true })
    return () => document.removeEventListener('pointermove', move)
  }, [])
  const [menu, setMenu] = useState<'nav' | 'settings' | null>(null)
  const [dark, setDark] = useState(()=>readPreference('dark',false))
  const [large, setLarge] = useState(()=>readPreference('large',false))
  const [contrast, setContrast] = useState(()=>readPreference('contrast',false))
  const header = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const main = useRef<HTMLElement>(null)
  const lastTab = useRef(tab)
  useEffect(()=>{
    document.title = (tabs.find(item=>item.id===tab)?.label ?? 'Beranda')+' · AlgoVis 3D'
  },[tab])
  useEffect(()=>{
    try {
      for (const [name,value] of Object.entries({dark,large,contrast})) {
        localStorage.setItem('algovis.display.'+name,String(value))
      }
    } catch { /* Pengaturan tetap berlaku ketika penyimpanan browser dibatasi. */ }
  },[dark,large,contrast])
  useEffect(() => {
    const change = () => {
      setTab(tabFromUrl())
      setMenu(null)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    if (lastTab.current === tab) return
    lastTab.current = tab
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [tab])
  // Dashboard tidak memuat dunia 3D berat, jadi preloader boleh ditutup
  // setelah font siap tanpa menunggu event dari halaman cerita.
  useEffect(() => {
    if (tab !== 'home') return
    const id = window.setTimeout(() => {
      window.dispatchEvent(new Event('algovis:ready'))
    }, 0)
    return () => window.clearTimeout(id)
  }, [tab])
  useEffect(() => {
    document.documentElement.classList.toggle('large-type', large)
    return () => document.documentElement.classList.remove('large-type')
  }, [large])
  useEffect(() => {
    if (!menu) return
    const outside = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setMenu(null)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(null)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [menu])
  function navigate(next: Route) {
    setMenu(null)
    setTab(next)
    window.location.hash = next
    if (next === tab) window.scrollTo(0, 0)
  }
  return (
    <div
      className={
        'studio ' + (dark ? 'dark ' : '') + (contrast ? 'high-contrast ' : '') + (tab === 'kisah' ? 'is-home ' : '') + (tab === 'home' ? 'is-dashboard ' : '') + (loaded ? 'is-loaded' : 'is-loading')
      }
    >
      {!loaded && <Preloader onDone={() => setLoaded(true)} />}
      {loaded && tab !== 'home' && tab !== 'kisah' && canAmbient() && (
        <Suspense fallback={null}>
          <AmbientField />
        </Suspense>
      )}
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          main.current?.focus()
        }}
      >
        Langsung ke konten
      </a>
      <header className="masthead" ref={header}>
        <div className="shell header-row">
          <button
            className="wordmark"
            onClick={() => navigate('home')}
            aria-label="AlgoVis 3D, beranda"
          >
            <img src="/favicon.svg" alt="" width="32" height="32" />
            AlgoVis<sup>3D</sup>
          </button>
          <nav
            id="navigation"
            aria-label="Navigasi modul utama"
            className={'nav-links ' + (menu === 'nav' ? 'open' : '')}
          >
            {tabs.map((item) => (
              <button
                key={item.id}
                aria-current={tab === item.id ? 'page' : undefined}
                onClick={() => navigate(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="header-tools">
            <button
              className="icon-button"
              title="Pengaturan tampilan"
              aria-label="Pengaturan tampilan"
              aria-expanded={menu === 'settings'}
              aria-controls="display-settings"
              onClick={(e) => {
                trigger.current = e.currentTarget
                setMenu(menu === 'settings' ? null : 'settings')
              }}
            >
              <Settings2 size={18} />
            </button>
            <button
              className="icon-button menu-button"
              aria-label="Menu navigasi"
              aria-expanded={menu === 'nav'}
              aria-controls="navigation"
              onClick={(e) => {
                trigger.current = e.currentTarget
                setMenu(menu === 'nav' ? null : 'nav')
              }}
            >
              {menu === 'nav' ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
          {menu === 'settings' && (
            <div
              className="settings-panel"
              id="display-settings"
              aria-label="Pengaturan tampilan"
            >
              <button aria-pressed={dark} onClick={() => setDark(!dark)}>
                {dark ? <Moon size={16} /> : <Sun size={16} />}Mode gelap
                <i />
              </button>
              <button aria-pressed={large} onClick={() => setLarge(!large)}>
                <Type size={16} />
                Teks besar
                <i />
              </button>
              <button
                aria-pressed={contrast}
                onClick={() => setContrast(!contrast)}
              >
                <Contrast size={16} />
                Kontras tinggi
                <i />
              </button>
            </div>
          )}
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        ref={main}
        className={tab === 'kisah' ? 'story-main' : tab === 'home' ? 'dashboard-main' : 'shell'}
      >
        {tab === 'home' && (
          <DashboardHome onNavigate={navigate} onOpenStory={() => navigate('kisah')} />
        )}
        {tab === 'kisah' && <StoryHome onNavigate={navigate} dark={dark} />}
        {tab !== 'home' && tab !== 'kisah' && (
          <div className={'lab-page lab-' + tab} key={tab}>
            <button className="back-link" onClick={() => navigate('home')}>
              <ArrowLeft size={14} /> Kembali ke beranda
            </button>
            {tab === 'sorting' && <SortingLab />}
            {tab === 'pathfinding' && <PathfindingLab />}
            {tab === 'logic' && <LogicGateLab />}
            {tab === 'quiz' && <QuizChallenge />}
          </div>
        )}
      </main>
      <footer className="shell site-footer">
        <div>
          <img src="/favicon.svg" alt="" width="18" height="18" /> AlgoVis 3D
        </div>
        <span>Studio pembelajaran algoritma</span>
      </footer>
    </div>
  )
}
export default App
