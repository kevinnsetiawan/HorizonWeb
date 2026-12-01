import { useState } from 'react'
import { Box, Contrast, Moon, Sun, Type } from 'lucide-react'
import { DashboardHome, type DashboardTab } from './components/DashboardHome'
import { LogicGateLab } from './components/LogicGateLab'
import { PathfindingLab } from './components/PathfindingLab'
import { QuizChallenge } from './components/QuizChallenge'
import { SortingLab } from './components/SortingLab'

const NAV_ITEMS: Array<{ id: DashboardTab; label: string }> = [
  { id: 'home', label: 'Beranda' },
  { id: 'sorting', label: '3D Sorting' },
  { id: 'pathfinding', label: '3D Pathfinding' },
  { id: 'logic', label: '3D PCB Logika' },
  { id: 'quiz', label: 'Kuis Evaluasi' },
]

export function App() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('home')
  const [darkMode, setDarkMode] = useState(true)
  const [largeText, setLargeText] = useState(false)
  const [highContrast, setHighContrast] = useState(false)

  const navigateTo = (tab: DashboardTab) => {
    setActiveTab(tab)
    document.documentElement.scrollTop = 0
  }

  return (
    <div className={`${darkMode ? 'dark' : ''} ${highContrast ? 'high-contrast' : ''}`}>
      <div
        className={`flex min-h-screen flex-col bg-zinc-50 text-zinc-900 transition-colors dark:bg-black dark:text-zinc-100 ${
          largeText ? 'text-lg' : 'text-base'
        }`}
      >
        {/* Minimalist Studio Header */}
        <header className="sticky top-0 z-30 bg-white/90 shadow-[0_1px_0_#d6dfed,0_6px_20px_#536fa411] backdrop-blur-xl dark:bg-black/90 dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:min-h-[5.375rem] sm:px-7">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-700 bg-linear-to-b from-blue-600 to-blue-700 text-white shadow-sm lg:size-11 dark:bg-zinc-100 dark:bg-none dark:text-zinc-950 dark:shadow-none">
                <Box className="size-4 stroke-[2.25] lg:size-6" />
              </div>
              <span className="text-sm font-bold tracking-tight text-zinc-900 lg:text-xl dark:text-white">
                AlgoVis
              </span>
            </button>

            <nav
              aria-label="Navigasi modul utama"
              className="order-last flex w-full flex-wrap justify-center gap-0.5 rounded-3xl bg-slate-100/85 p-1 lg:order-none lg:w-auto lg:rounded-full lg:bg-transparent dark:bg-[#1a1a1b]"
            >
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  aria-current={activeTab === item.id ? 'page' : undefined}
                  className={`rounded-full px-3 py-2 text-sm font-semibold transition-colors sm:px-4 lg:py-3 lg:text-base xl:px-6 xl:text-lg ${
                    activeTab === item.id
                      ? 'bg-white text-slate-950 shadow-[0_3px_12px_#1e3a5f29] dark:text-zinc-950 dark:shadow-none'
                      : 'text-slate-700 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Accessibility Toolbar */}
            <div className="flex items-center gap-1" aria-label="Pengaturan aksesibilitas">
              <button
                type="button"
                aria-label="Toggle ukuran teks besar"
                aria-pressed={largeText}
                title="Perbesar Teks"
                onClick={() => setLargeText((p) => !p)}
                className={`rounded-lg border p-2 text-xs transition ${
                  largeText
                    ? 'border-zinc-400 bg-zinc-200 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-white'
                    : 'border-transparent text-zinc-500 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800/60'
                }`}
              >
                <Type className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Toggle kontras tinggi"
                aria-pressed={highContrast}
                title="Mode Kontras Tinggi"
                onClick={() => setHighContrast((p) => !p)}
                className={`rounded-lg border p-2 text-xs transition ${
                  highContrast
                    ? 'border-zinc-400 bg-zinc-200 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-white'
                    : 'border-transparent text-zinc-500 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800/60'
                }`}
              >
                <Contrast className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Toggle mode gelap"
                aria-pressed={darkMode}
                title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
                onClick={() => setDarkMode((p) => !p)}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800/60"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main
          className={`w-full flex-1 ${
            activeTab === 'home' ? '' : 'p-(--page-gutter)'
          }`}
        >
          {activeTab === 'home' && <DashboardHome darkMode={darkMode} onNavigate={navigateTo} />}
          {activeTab === 'sorting' && <SortingLab />}
          {activeTab === 'pathfinding' && <PathfindingLab darkMode={darkMode} />}
          {activeTab === 'logic' && <LogicGateLab />}
          {activeTab === 'quiz' && <QuizChallenge />}
        </main>

        <footer className="mt-8 border-t border-zinc-200 px-4 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
          AlgoVis 3D — Platform Pembelajaran Digital Interaktif melalui Visualisasi & Simulasi.
        </footer>
      </div>
    </div>
  )
}

export default App
