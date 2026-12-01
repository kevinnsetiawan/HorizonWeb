import { useState } from 'react'
import { Award, CheckCircle2, RotateCcw, XCircle } from 'lucide-react'

interface Question {
  id: string
  topic: 'Sorting' | 'Pathfinding' | 'Gerbang Logika'
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

const QUESTIONS: Question[] = [
  {
    id: 'q1',
    topic: 'Sorting',
    prompt:
      'Manakah algoritma sorting yang memiliki kompleksitas waktu rata-rata O(n log n) menggunakan strategi "Pecah dan Taklukkan" (pivot)?',
    options: ['Bubble Sort', 'Selection Sort', 'Quick Sort', 'Insertion Sort'],
    correctIndex: 2,
    explanation:
      'Quick Sort memilih elemen pivot untuk membagi array menjadi dua bagian kecil dan besar secara rekursif, menghasilkan rata-rata O(n log n).',
  },
  {
    id: 'q2',
    topic: 'Sorting',
    prompt:
      'Pada Bubble Sort, jika dalam satu putaran penuh tidak ada satu pun pertukaran elemen, apa artinya?',
    options: [
      'Array masih acak dan harus diulang',
      'Array sudah terurut sempurna sehingga proses bisa berhenti lebih awal',
      'Terjadi error pada perbandingan indeks',
      'Elemen terakhir belum berada di posisi final',
    ],
    correctIndex: 1,
    explanation:
      'Tidak adanya pertukaran menandakan setiap pasangan bersebelahan sudah memenuhi urutan, sehingga kompleksitas terbaiknya menjadi O(n).',
  },
  {
    id: 'q3',
    topic: 'Pathfinding',
    prompt:
      'Mengapa algoritma A* (A-Star) umumnya memeriksa lebih sedikit sel dibanding Dijkstra pada peta terbuka?',
    options: [
      'Karena A* mengabaikan tembok rintangan',
      'Karena A* menggunakan fungsi heuristik (estimasi jarak ke tujuan) untuk memprioritaskan arah',
      'Karena A* hanya berjalan secara diagonal',
      'Karena A* tidak menjamin rute terpendek',
    ],
    correctIndex: 1,
    explanation:
      'A* menggabungkan jarak tempuh nyata (g) dan estimasi jarak Manhattan ke target (h), sehingga pencarian fokus menuju target.',
  },
  {
    id: 'q4',
    topic: 'Pathfinding',
    prompt:
      'Struktur data utama yang digunakan oleh Breadth-First Search (BFS) untuk menjelajahi sel lapis demi lapis adalah...',
    options: ['Stack (LIFO)', 'Queue (FIFO)', 'Binary Tree', 'Hash Map'],
    correctIndex: 1,
    explanation:
      'BFS menggunakan Queue (First-In, First-Out) agar sel yang paling dekat dengan titik awal selalu diperiksa lebih dulu.',
  },
  {
    id: 'q5',
    topic: 'Gerbang Logika',
    prompt:
      'Jika Input A = 1 dan Input B = 1 dimasukkan ke dalam sirkuit Half-Adder, berapakah nilai Sum dan Carry-nya?',
    options: [
      'Sum = 1, Carry = 0',
      'Sum = 0, Carry = 1',
      'Sum = 1, Carry = 1',
      'Sum = 0, Carry = 0',
    ],
    correctIndex: 1,
    explanation:
      'Dalam penjumlahan biner, 1 + 1 = 10₂. Digit satuan (Sum = A ⊕ B) adalah 0, dan digit simpanan (Carry = A · B) adalah 1.',
  },
  {
    id: 'q6',
    topic: 'Gerbang Logika',
    prompt: 'Gerbang logika manakah yang hanya menghasilkan output 1 jika kedua inputnya berbeda?',
    options: ['AND', 'OR', 'XOR', 'NAND'],
    correctIndex: 2,
    explanation:
      'XOR (Exclusive OR) bernilai 1 apabila (A=1, B=0) atau (A=0, B=1), dan bernilai 0 jika keduanya sama.',
  },
]

export function QuizChallenge() {
  const [answers, setAnswers] = useState<Record<string, number>>({})

  const answeredCount = Object.keys(answers).length
  const score = QUESTIONS.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0,
  )

  const handleSelect = (qId: string, optionIdx: number) => {
    if (answers[qId] !== undefined) return
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }))
  }

  return (
    <section aria-labelledby="quiz-heading" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="quiz-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
            Kuis Evaluasi Pemahaman
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Uji pemahamanmu setelah bereksperimen di modul Sorting, Pathfinding, dan Gerbang Logika.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-bold text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200">
            <Award className="h-4 w-4" />
            Skor: {score} / {QUESTIONS.length}
          </div>
          <button
            type="button"
            onClick={() => setAnswers({})}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" /> Ulangi Kuis
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-300"
          style={{ width: `${Math.round((answeredCount / QUESTIONS.length) * 100)}%` }}
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {QUESTIONS.map((q, qIdx) => {
          const selected = answers[q.id]
          const isAnswered = selected !== undefined

          return (
            <article
              key={q.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {q.topic}
                  </span>
                  <span className="font-mono text-xs text-slate-400">Soal #{qIdx + 1}</span>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white">{q.prompt}</h3>

                <div className="mt-4 space-y-2">
                  {q.options.map((opt, idx) => {
                    const isCorrectOption = idx === q.correctIndex
                    const isSelectedOption = idx === selected

                    let btnStyle =
                      'border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-indigo-500'

                    if (isAnswered) {
                      if (isCorrectOption) {
                        btnStyle =
                          'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold dark:bg-emerald-950/50 dark:text-emerald-200'
                      } else if (isSelectedOption) {
                        btnStyle =
                          'border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-950/50 dark:text-rose-200'
                      } else {
                        btnStyle =
                          'border-slate-200 bg-slate-50 opacity-60 dark:border-slate-800 dark:bg-slate-900'
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelect(q.id, idx)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${btnStyle}`}
                      >
                        <span>{opt}</span>
                        {isAnswered && isCorrectOption && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        {isAnswered && isSelectedOption && !isCorrectOption && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {isAnswered && (
                <div className="mt-4 rounded-xl bg-slate-100 p-3 text-xs leading-relaxed text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <strong className="font-bold">Pembahasan:</strong> {q.explanation}
                </div>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
