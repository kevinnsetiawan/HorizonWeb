import { useMemo, useState } from 'react'
import { Shuffle } from 'lucide-react'
import { generateSortingSteps, SORTING_METADATA, type SortingAlgorithm } from '../algorithms/sorting'
import { SortingScene3D } from './three/LabScenes'
import { ChoiceGroup, LabHeading, Legend, Measurements, Playback } from './LabWorkbench'
import { usePlayback } from './usePlayback'

const DEFAULT_ARRAY = [42, 17, 65, 9, 31, 54, 23, 38]
const algorithms = Object.values(SORTING_METADATA).map(({id,name})=>({id,name}))

export function SortingLab() {
  const [algorithm,setAlgorithm] = useState<SortingAlgorithm>('bubble')
  const [data,setData] = useState(DEFAULT_ARRAY)
  const [entry,setEntry] = useState(DEFAULT_ARRAY.join(', '))
  const [error,setError] = useState('')
  const steps = useMemo(()=>generateSortingSteps(algorithm,data),[algorithm,data])
  const player = usePlayback(steps.length,380)
  const step = steps[player.index]
  const meta = SORTING_METADATA[algorithm]

  function apply(values:number[]) {
    setData(values)
    setEntry(values.join(', '))
    setError('')
    player.seek(0)
  }
  function submit() {
    const values = entry.split(',').map(token=>Number(token.trim()))
    if (values.length<3 || values.length>14 || values.some(n=>!Number.isFinite(n) || n<1 || n>100)) {
      setError('Gunakan 3 sampai 14 angka dari 1 sampai 100. Pisahkan setiap angka dengan koma.')
      return
    }
    apply(values)
  }
  return <section aria-labelledby="sorting-heading">
    <LabHeading id="sorting-heading" title="Lab sorting" description="Amati dua nilai yang dibandingkan, lalu ikuti perpindahannya sampai seluruh data terurut." reading={data.length} unit="nilai dalam deret"/>
    <ChoiceGroup label="Algoritma" choices={algorithms} selected={algorithm} onChange={value=>{setAlgorithm(value);player.seek(0)}}/>
    <div className="bench-grid">
      <div className="bench-main">
        <SortingScene3D step={step}/>
        <Playback player={player} action="Putar" message={step.description} minDelay={60} maxDelay={900} speedStep={20}/>
        <Legend items={[[ 'idle','Belum terurut' ],['compare','Dibandingkan'],['swap','Ditukar'],['sorted','Posisi akhir']]}/>
      </div>
      <aside className="bench-notes">
        <section className="field-sheet">
          <h2>Jejak pseudocode</h2>
          <ol className="code-lines">{meta.pseudocode.map((line,i)=>
            <li key={i} aria-current={step.activeLine===i?'step':undefined}><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span><code>{line}</code></li>
          )}</ol>
          <Measurements items={[[ 'Perbandingan',step.comparisons ],['Pertukaran',step.swaps],['Waktu rata-rata',meta.timeAvg],['Memori',meta.space]]}/>
        </section>
        <section className="note-section">
          <h2>Data percobaan</h2>
          <form onSubmit={e=>{e.preventDefault(); submit()}}>
            <label htmlFor="custom-array-input">3–14 angka dari 1 sampai 100</label>
            <div className="data-entry"><input id="custom-array-input" value={entry} onChange={e=>setEntry(e.target.value)} aria-invalid={Boolean(error)} aria-describedby={error?'array-error':undefined}/><button className="quiet-button">Terapkan</button></div>
            {error && <p className="form-error" role="alert" id="array-error">{error}</p>}
          </form>
          <button className="inline-action" onClick={()=>apply(Array.from({length:8},()=>Math.floor(Math.random()*80)+10))}><Shuffle size={15}/> Acak data</button>
        </section>
      </aside>
    </div>
    <div className="reading-note"><h2>Cara kerja {meta.name}</h2><p>{meta.analogy}</p></div>
  </section>
}
