import { useMemo, useState } from 'react'
import { generateMazePreset, generatePathfindingSteps, PATHFINDING_METADATA, toKey, type Coord, type PathfindingAlgorithm } from '../algorithms/pathfinding'
import { PathfindingScene3D } from './three/LabScenes'
import { ChoiceGroup, LabHeading, Legend, Measurements, Playback } from './LabWorkbench'
import { usePlayback } from './usePlayback'

const ROWS=10, COLS=16
const DEFAULT_START:Coord={row:4,col:2}, DEFAULT_END:Coord={row:4,col:13}
const algorithms = [{id:'bfs',name:'BFS'},{id:'dijkstra',name:'Dijkstra'},{id:'astar',name:'A*'}] as const
const editors = [{id:'wall',name:'Tembok'},{id:'start',name:'Titik awal'},{id:'end',name:'Tujuan'}] as const
type EditTool = typeof editors[number]['id']
type Preset = 'open' | 'corridor' | 'zigzag'

export function PathfindingLab() {
  const [algorithm,setAlgorithm] = useState<PathfindingAlgorithm>('astar')
  const [start,setStart] = useState(DEFAULT_START)
  const [end,setEnd] = useState(DEFAULT_END)
  const [walls,setWalls] = useState(()=>generateMazePreset('corridor',ROWS,COLS,DEFAULT_START,DEFAULT_END))
  const [editTool,setEditTool] = useState<EditTool>('wall')
  const result = useMemo(()=>generatePathfindingSteps(algorithm,ROWS,COLS,start,end,walls),[algorithm,start,end,walls])
  const player = usePlayback(result.steps.length,90)
  const step = result.steps[player.index]
  const meta = PATHFINDING_METADATA[algorithm]
  const length = player.index === player.last ? (result.pathFound ? result.pathLength+' langkah' : 'Buntu') : 'Belum selesai'

  function edit(row:number,col:number) {
    const key = toKey(row,col)
    if ((key===toKey(start.row,start.col) && editTool!=='start') || (key===toKey(end.row,end.col) && editTool!=='end')) return
    player.seek(0)
    setWalls(prev=>{
      const next = new Set(prev)
      if (editTool==='wall' && !prev.has(key)) next.add(key)
      else next.delete(key)
      return next
    })
    if (editTool==='start') setStart({row,col})
    if (editTool==='end') setEnd({row,col})
  }
  function preset(kind:Preset) {
    player.seek(0)
    setWalls(generateMazePreset(kind,ROWS,COLS,start,end))
  }
  return <section aria-labelledby="pathfinding-heading">
    <LabHeading id="pathfinding-heading" title="Lab pathfinding" description="Gambar rintangan, pindahkan tujuan, dan lihat sel mana yang dipilih algoritma untuk mencari jalan." reading="10 × 16" unit="ukuran peta"/>
    <ChoiceGroup label="Algoritma" choices={algorithms} selected={algorithm} onChange={value=>{setAlgorithm(value);player.seek(0)}}/>
    <div className="bench-grid">
      <div className="bench-main">
        <div className="map-tools"><ChoiceGroup label="Edit peta" choices={editors} selected={editTool} onChange={setEditTool}/></div>
        <PathfindingScene3D rows={ROWS} cols={COLS} start={start} end={end} walls={walls} step={step} onTileClick={edit}/>
        <Playback player={player} action="Cari rute" message={step.description} minDelay={20} maxDelay={250} speedStep={10}/>
        <Legend items={[[ 'start','Awal' ],['end','Tujuan'],['wall','Tembok'],['compare','Antrean'],['visited','Diperiksa'],['path','Rute']]}/>
      </div>
      <aside className="bench-notes">
        <section className="field-sheet"><h2>Catatan pencarian</h2>
          <div className="big-reading"><strong>{step.visited.length}</strong><span>dari {ROWS*COLS} sel diperiksa</span></div>
          <Measurements items={[[ 'Dalam antrean',step.frontier.length ],['Tembok',walls.size],['Panjang rute',length],['Heuristik',meta.usesHeuristic?'Manhattan':'Tanpa heuristik']]}/>
        </section>
        <section className="note-section"><h2>Bentuk peta</h2>
          <div className="preset-list">{([['open','Kosong'],['corridor','Koridor'],['zigzag','Zigzag']] as const).map(([id,name])=>
            <button className="preset" key={id} onClick={()=>preset(id)}><span className={'preset-map preset-'+id} aria-hidden="true">{Array.from({length:30},(_,i)=><i key={i} data-wall={id==='corridor' ? i%6===3 && i!==21 : id==='zigzag' && ((i%6===1 && i<24)||(i%6===4 && i>5))}/>)}</span>{name}</button>
          )}</div>
        </section>
      </aside>
    </div>
    <div className="reading-note"><h2>{meta.name}</h2><div><p>{meta.description}</p><p>{meta.analogy}</p></div></div>
  </section>
}
