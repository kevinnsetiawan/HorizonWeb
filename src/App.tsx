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

  return (
    <div className={`${darkMode ? 'dark' : ''} ${highContrast ? 'high-contrast' : ''}`}>
      <div
        className={`min-h-screen bg-zinc-50 text-zinc-900 transition-colors dark:bg-[#09090b] dark:text-zinc-100 ${
          largeText ? 'text-lg' : 'text-base'
        }`}
      >
        {/* Minimalist Studio Header */}
        <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-zinc-50/85 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-[#09090b]/85">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950">
                <Box className="h-4 w-4 stroke-[2.25]" />
              </div>
              <span className="text-sm font-bold tracking-tight text-zinc-900 dark:text-white">
                AlgoVis <span className="font-mono text-xs font-normal text-zinc-500">3D</span>
              </span>
            </button>

            <nav aria-label="Navigasi modul utama" className="flex flex-wrap gap-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={activeTab === item.id ? 'page' : undefined}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    activeTab === item.id
                      ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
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
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          {activeTab === 'home' && <DashboardHome onNavigate={setActiveTab} />}
          {activeTab === 'sorting' && <SortingLab />}
          {activeTab === 'pathfinding' && <PathfindingLab />}
          {activeTab === 'logic' && <LogicGateLab />}
          {activeTab === 'quiz' && <QuizChallenge />}
        </main>

        <footer className="mt-12 border-t border-zinc-200 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-500">
          AlgoVis 3D — Platform Pembelajaran Digital Interaktif melalui Visualisasi & Simulasi.
        </footer>
      </div>
    </div>
  )
}

export default App
