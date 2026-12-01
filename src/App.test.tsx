import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'

describe('AlgoVis UI & Accessibility', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/')
    window.sessionStorage.clear()
    window.localStorage.clear()
  })

  it('renders the dashboard and navigates to each simulation module', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Belajar algoritma lewat simulasi ruang 3D/i,
      }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Kisah' }))
    expect(
      screen.getByRole('heading', { level: 1, name: /Kisah Algoritma/i }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Sorting' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Lab sorting' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Pathfinding' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Lab pathfinding' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Baris 1, kolom 1, kosong' }))
    expect(screen.getByRole('button', { name: 'Baris 1, kolom 1, tembok' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Logika' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Gerbang logika' })).toBeInTheDocument()
  })

  it('toggles Logic Gate inputs and updates output state', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Logika' }))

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
    fireEvent.click(screen.getAllByRole('button', { name: 'Kuis' })[0])

    expect(screen.getByText(/Skor: 0 \/ 6/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Quick Sort' }))
    expect(screen.getByText(/Skor: 1 \/ 6/i)).toBeInTheDocument()
  })
})
