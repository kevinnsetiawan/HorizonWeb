import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import type { usePlayback } from './usePlayback'

export function LabHeading({ id, title, description, reading, unit }: {
  id: string; title: string; description: string; reading: ReactNode; unit: string
}) {
  return <header className="lab-heading">
    <div><h1 id={id}>{title}</h1><p>{description}</p></div>
    <div className="heading-measure"><strong>{reading}</strong><span>{unit}</span></div>
  </header>
}

export function ChoiceGroup<T extends string>({ label, choices, selected, onChange }: {
  label: string; choices: ReadonlyArray<{ id: T; name: string }>; selected: T; onChange: (value:T) => void
}) {
  return <div className="choice-line" role="group" aria-label={label}>
    <span className="choice-label" aria-hidden="true">{label}</span>
    <div className="choices">{choices.map(({id,name}) =>
      <button type="button" key={id} aria-pressed={selected===id} onClick={() => onChange(id)}>{name}</button>
    )}</div>
  </div>
}

export function Measurements({ items }: {items: ReadonlyArray<[string,ReactNode]>}) {
  return <dl className="measurements">{items.map(([label,value]) =>
    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
  )}</dl>
}

export function Playback({ player, action, message, minDelay, maxDelay, speedStep }: {
  player: ReturnType<typeof usePlayback>; action:string; message:string; minDelay:number; maxDelay:number; speedStep:number
}) {
  const {index,last,playing,delay,seek} = player
  const label = playing ? 'Jeda' : index === last ? 'Ulangi' : action
  return <div className="transport">
    <div className="step-readout">
      <span>Langkah <b>{index+1}</b> / {last+1}</span>
      <input type="range" aria-label="Pilih langkah simulasi" aria-valuetext={'Langkah '+(index+1)+' dari '+(last+1)} min={1} max={last+1} value={index+1} onChange={e=>seek(Number(e.target.value)-1)} />
    </div>
    <p className="step-message" role="status" aria-live={playing?'off':'polite'}>{message}</p>
    <div className="playback-row">
      <div className="playback-buttons">
        <button className="square" aria-label="Reset simulasi" title="Kembali ke awal" onClick={()=>seek(0)}><RotateCcw size={16}/></button>
        <button className="square" aria-label="Langkah sebelumnya" title="Langkah sebelumnya" disabled={index===0} onClick={()=>seek(index-1)}><ChevronLeft size={19}/></button>
        <button className="run-button" onClick={player.toggle}>{playing?<Pause size={15}/>:<Play size={15}/>} {label}</button>
        <button className="square" aria-label="Langkah berikutnya" title="Langkah berikutnya" disabled={index===last} onClick={()=>seek(index+1)}><ChevronRight size={19}/></button>
      </div>
      <label className="speed-control">Kecepatan
        <input aria-label="Kecepatan pemutaran" aria-valuetext={delay+' milidetik per langkah'} type="range" min={minDelay} max={maxDelay} step={speedStep} value={minDelay+maxDelay-delay} onChange={e=>player.setDelay(minDelay+maxDelay-Number(e.target.value))}/>
      </label>
    </div>
  </div>
}

export function Legend({ items }: {items: ReadonlyArray<[string,string]>}) {
  return <ul className="lab-legend" aria-label="Legenda">{items.map(([key,label]) =>
    <li key={key}><i aria-hidden="true" className={'mark-'+key}/>{label}</li>
  )}</ul>
}
