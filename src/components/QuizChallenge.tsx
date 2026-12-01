import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, RotateCcw, X } from 'lucide-react'
import { LabHeading } from './LabWorkbench'
import type { QuizEventDetail, QuizResult } from './three/QuizStage'

const QuizStage = lazy(() => import('./three/QuizStage'))
const canStage = () => typeof window.WebGL2RenderingContext !== 'undefined'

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

const QUIZ_KEY = 'algovis.quiz.v1'
const topics = [...new Set(QUESTIONS.map(q=>q.topic))]
const routes = {Sorting:'sorting',Pathfinding:'pathfinding','Gerbang Logika':'logic'}

function readAnswers(): Record<string,number> {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(QUIZ_KEY) || '{}')
    if (!saved || typeof saved !== 'object') return {}
    const restored: Record<string,number> = {}
    for (const q of QUESTIONS) {
      const value = (saved as Record<string,unknown>)[q.id]
      if (typeof value==='number' && Number.isInteger(value) && value>=0 && value<q.options.length) restored[q.id]=value
    }
    return restored
  } catch { return {} }
}

export function QuizChallenge() {
  const [answers,setAnswers] = useState(readAnswers)
  const [index,setIndex] = useState(()=>Math.max(0,QUESTIONS.findIndex(q=>answers[q.id]===undefined)))
  const completed = Object.keys(answers).length
  const [review,setReview] = useState(completed===QUESTIONS.length)
  const question = QUESTIONS[index]
  const selected = answers[question.id]
  const answered = selected!==undefined
  const score = QUESTIONS.filter(q=>answers[q.id]===q.correctIndex).length
  const title = useRef<HTMLHeadingElement>(null)
  const moveFocus = useRef(false)
  useEffect(()=>{
    try {sessionStorage.setItem(QUIZ_KEY,JSON.stringify(answers))} catch { /* Browser storage can be disabled. */ }
  },[answers])
  // Kabari panggung 3D: hasil per soal + jawaban terbaru (untuk denyut / getar permata).
  const prevAnswers = useRef(answers)
  useEffect(()=>{
    const results:QuizResult[] = QUESTIONS.map(q=>answers[q.id]===undefined?null:answers[q.id]===q.correctIndex?'benar':'salah')
    const fresh = QUESTIONS.filter(q=>answers[q.id]!==undefined && prevAnswers.current[q.id]===undefined)
    const last: QuizEventDetail['last'] = fresh.length===1 ? (answers[fresh[0].id]===fresh[0].correctIndex?'benar':'salah') : undefined
    prevAnswers.current = answers
    const send = (detail:QuizEventDetail) => window.dispatchEvent(new CustomEvent('algovis:quiz',{detail}))
    send({results,last})
    const reply = () => send({results})
    window.addEventListener('algovis:quiz-request',reply)
    return ()=>window.removeEventListener('algovis:quiz-request',reply)
  },[answers])
  useEffect(()=>{
    if (moveFocus.current) {title.current?.focus();moveFocus.current=false}
  },[index,review])

  function go(next:number) { moveFocus.current=true;setReview(false);setIndex(next) }
  function reset() {setAnswers({});go(0)}
  function nextQuestion() {
    if(completed===QUESTIONS.length) {moveFocus.current=true;setReview(true);return}
    const next=QUESTIONS.findIndex((q,i)=>i>index && answers[q.id]===undefined)
    go(next>=0?next:QUESTIONS.findIndex(q=>answers[q.id]===undefined))
  }
  return <section aria-labelledby="quiz-heading">
    {canStage() && <Suspense fallback={null}><QuizStage/></Suspense>}
    <LabHeading id="quiz-heading" title="Uji pemahaman" description="Enam soal tentang pengurutan, pencarian rute, dan logika biner. Setiap jawaban disertai pembahasan." reading={completed+' / '+QUESTIONS.length} unit="soal terjawab"/>
    <div className="bench-grid quiz-grid">
      <div className="quiz-paper">
        {review ? <>
          <h2 ref={title} tabIndex={-1}>Hasil percobaan</h2>
          <p>Kamu menjawab {score} dari {QUESTIONS.length} soal dengan benar.</p>
          <div className="result-topics">{topics.map(topic=>{
            const group=QUESTIONS.filter(q=>q.topic===topic)
            return <div key={topic}><span>{topic}</span><b>{group.filter(q=>answers[q.id]===q.correctIndex).length} / {group.length}</b><a href={'#'+routes[topic]}>Buka lab <ArrowRight size={14}/></a></div>
          })}</div>
          <button className="run-button" onClick={()=>go(0)}>Tinjau jawaban <ArrowRight size={16}/></button>
        </>:<>
          <div className="question-meta"><span>Soal {index+1} dari {QUESTIONS.length}</span><span>{question.topic}</span></div>
          <h2 className="question-prompt" ref={title} tabIndex={-1}>{question.prompt}</h2>
          <div className="answer-list">{question.options.map((option,i)=>{
            const correct=answered && i===question.correctIndex
            const wrong=answered && selected===i && !correct
            return <button key={question.id+i} disabled={answered} aria-label={option} className="answer" data-state={correct?'correct':wrong?'wrong':'open'} onClick={()=>setAnswers(prev=>prev[question.id]!==undefined?prev:{...prev,[question.id]:i})}>
              <span className="answer-letter" aria-hidden="true">{String.fromCharCode(65+i)}</span><span>{option}</span>{correct?<Check size={18}/>:wrong?<X size={18}/>:null}
            </button>
          })}</div>
          {answered && <div className="answer-feedback" role="status"><strong>{selected===question.correctIndex?'Jawaban benar.':'Jawaban yang benar: '+question.options[question.correctIndex]+'.'}</strong><p>{question.explanation}</p></div>}
          <div className="question-controls"><button className="quiet-button" disabled={index===0} onClick={()=>go(index-1)}><ArrowLeft size={15}/> Sebelumnya</button>
            <button className={answered?'run-button':'quiet-button'} disabled={!answered && index===QUESTIONS.length-1} onClick={()=>answered?nextQuestion():go(index+1)}>{completed===QUESTIONS.length?'Lihat hasil':answered?'Lanjutkan':'Lewati soal'}<ArrowRight size={15}/></button></div>
        </>}
      </div>
      <aside className="bench-notes">
        <section className="field-sheet quiz-sheet"><h2>Lembar jawaban</h2><p className="score-tag">Skor: {score} / {QUESTIONS.length}</p>
          <nav aria-label="Pilih soal" className="question-map">{topics.map(topic=>
            <div key={topic}><span>{topic}</span><div>{QUESTIONS.map((q,i)=>q.topic===topic && <button key={q.id} aria-label={'Soal '+(i+1)+', '+(answers[q.id]===undefined?'belum dijawab':answers[q.id]===q.correctIndex?'benar':'salah')} aria-current={!review && index===i?'step':undefined} onClick={()=>go(i)}>
              {i+1}{answers[q.id]!==undefined && (answers[q.id]===q.correctIndex?<Check size={12}/>:<X size={12}/>)}</button>)}</div></div>
          )}</nav>
        </section>
        <button className="inline-action" disabled={!completed} onClick={reset}><RotateCcw size={15}/> Ulangi kuis</button>
      </aside>
    </div>
  </section>
}
