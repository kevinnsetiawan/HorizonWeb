import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('AlgoVis UI & Accessibility', () => {
  it('previews each module from the lab cards and opens it on click', () => {
    render(<App />)

    const preview = screen.getByRole('group', { name: /Kanvas 3D interaktif AlgoVis/i })
    expect(preview).toHaveAccessibleName(/Grid pathfinding/i)
    expect(screen.queryByRole('group', { name: 'Mode visual 3D' })).toBeNull()

    const sortingCard = screen.getByRole('button', { name: /Arena Sorting 3D/i })
    fireEvent.mouseEnter(sortingCard)
    expect(preview).toHaveAccessibleName(/Sorting/i)

    const logicCard = screen.getByRole('button', { name: /PCB Gerbang Logika 3D/i })
    fireEvent.focus(logicCard)
    expect(preview).toHaveAccessibleName(/Inti algoritma/i)

    fireEvent.mouseEnter(screen.getByRole('button', { name: /Labirin Pathfinding 3D/i }))
    expect(preview).toHaveAccessibleName(/Grid pathfinding/i)

    fireEvent.click(sortingCard)
    expect(screen.getByText('Arena Visualisasi Sorting')).toBeInTheDocument()
  })

  it('switches the dashboard theme while retaining the selected 3D mode', () => {
    render(<App />)

    const hero = screen.getByRole('region', { name: /Belajar algoritma/i })
    const theme = screen.getByRole('button', { name: 'Toggle mode gelap' })
    const preview = screen.getByRole('group', { name: /Kanvas 3D interaktif AlgoVis/i })
    fireEvent.mouseEnter(screen.getByRole('button', { name: /Arena Sorting 3D/i }))
    expect(hero.closest('.dark')).toBeInTheDocument()

    fireEvent.click(theme)
    expect(theme).toHaveAttribute('aria-pressed', 'false')
    expect(hero.closest('.dark')).toBeNull()
    expect(preview).toHaveAccessibleName(/Sorting/i)

    fireEvent.click(theme)
    expect(theme).toHaveAttribute('aria-pressed', 'true')
    expect(hero.closest('.dark')).toBeInTheDocument()
  })

  it('renders the home hero and navigates to each simulation module', () => {
    render(<App />)

    expect(
      screen.getByText(/Belajar algoritma lewat simulasi ruang 3D/i),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '3D Sorting' }))
    expect(screen.getByText('Arena Visualisasi Sorting')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '3D Pathfinding' }))
    expect(screen.getByText('Lab Pencarian Rute (Pathfinding)')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '3D PCB Logika' }))
    expect(screen.getByText('Sandbox Gerbang Logika Digital')).toBeInTheDocument()
  })

  it('toggles Logic Gate inputs and updates output state', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '3D PCB Logika' }))

    const inputABtn = screen.getByRole('button', { name: /Input A/i })
    const inputBBtn = screen.getByRole('button', { name: /Input B/i })

    // Default AND(0, 0) -> 0 (LOW)
    expect(screen.getByText('0 (LOW)')).toBeInTheDocument()

    fireEvent.click(inputABtn)
    fireEvent.click(inputBBtn)

    // AND(1, 1) -> 1 (HIGH)
    expect(screen.getByText('1 (HIGH)')).toBeInTheDocument()
  })

  it('updates quiz score when answering a question correctly', () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Kuis Evaluasi' })[0])

    expect(screen.getByText(/Skor: 0 \/ 6/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Quick Sort' }))
    expect(screen.getByText(/Skor: 1 \/ 6/i)).toBeInTheDocument()
  })
})
