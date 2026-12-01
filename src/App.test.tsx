import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('AlgoVis UI & Accessibility', () => {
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
