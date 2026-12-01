import { useState } from 'react'
import { ArrowRight, Check, Lightbulb } from 'lucide-react'
import { evaluateGate, GATE_METADATA, type GateType } from '../algorithms/logicGates'
import { LogicScene3D } from './three/LabScenes'
import { ChoiceGroup, LabHeading } from './LabWorkbench'

const gates = Object.values(GATE_METADATA).map(({id})=>({id,name:id === 'HALF_ADDER' ? 'Half-Adder' : id}))

function SignalInput({name,value,toggle}:{name:string; value:boolean; toggle:()=>void}) {
  return <button className="signal-input" aria-pressed={value} onClick={toggle}>
    <span>Input {name}</span><span className="toggle-bit" aria-hidden="true"><i/></span><b>{Number(value)}</b>
  </button>
}

function SignalOutput({name,value}:{name:string;value:boolean}) {
  return <div className="signal-output" data-on={value} role="status">
    <span><Lightbulb size={15}/>{name}</span><b>{value?'1 (HIGH)':'0 (LOW)'}</b>
  </div>
}

export function LogicGateLab() {
  const [gate,setGate] = useState<GateType>('AND')
  const [inputA,setInputA] = useState(false)
  const [inputB,setInputB] = useState(false)
  const meta = GATE_METADATA[gate]
  const result = evaluateGate(gate,inputA,inputB)
  const toggleA=()=>setInputA(v=>!v), toggleB=()=>setInputB(v=>!v)
  return <section aria-labelledby="logic-heading">
    <LabHeading id="logic-heading" title="Gerbang logika" description="Nyalakan satu sakelar, amati keluarannya, lalu cocokkan hasilnya dengan tabel kebenaran." reading={gate==='HALF_ADDER'?'½ ADD':gate} unit="sirkuit aktif"/>
    <ChoiceGroup label="Sirkuit" choices={gates} selected={gate} onChange={setGate}/>
    <div className="bench-grid">
      <div className="bench-main">
        <LogicScene3D gate={gate} inputsCount={meta.inputs} hasCarry={meta.hasCarry} inputA={inputA} inputB={inputB} output={result.output} carry={result.carry} onToggleA={toggleA} onToggleB={toggleB}/>
        <div className="signal-console">
          <div className="signal-bank"><SignalInput name="A" value={inputA} toggle={toggleA}/>{meta.inputs===2 && <SignalInput name="B" value={inputB} toggle={toggleB}/>}</div>
          <ArrowRight className="signal-flow" size={19} aria-hidden="true"/>
          <div className="signal-bank"><SignalOutput name={meta.hasCarry?'Sum':'Output Y'} value={result.output}/>{meta.hasCarry && <SignalOutput name="Carry" value={Boolean(result.carry)}/>}</div>
        </div>
      </div>
      <aside className="bench-notes">
        <section className="field-sheet"><h2>Tabel kebenaran</h2><p>Pilih kombinasi untuk menerapkannya pada sirkuit.</p>
          <table className="truth-table"><caption className="sr-only">Tabel kebenaran {meta.name}</caption><thead><tr>
            <th scope="col">A</th>{meta.inputs===2 && <th scope="col">B</th>}<th scope="col">{meta.hasCarry?'Sum':'Y'}</th>{meta.hasCarry && <th scope="col">Carry</th>}<th scope="col"><span className="sr-only">Pilih kombinasi</span></th>
          </tr></thead><tbody>{meta.truthTable.map(row=>{
            const active = row.a===Number(inputA) && (meta.inputs===1 || row.b===Number(inputB))
            return <tr key={String(row.a)+String(row.b)} data-current={active}>
              <td>{row.a}</td>{meta.inputs===2 && <td>{row.b}</td>}<td><b>{row.out}</b></td>{meta.hasCarry && <td><b>{row.carry}</b></td>}
              <td><button aria-pressed={active} aria-label={'Gunakan kombinasi A '+row.a+(meta.inputs===2?', B '+row.b:'')} onClick={()=>{setInputA(Boolean(row.a));if(meta.inputs===2) setInputB(Boolean(row.b))}}>{active?<Check size={15}/>:<ArrowRight size={15}/>}</button></td>
            </tr>
          })}</tbody></table>
        </section>
        <section className="note-section"><h2>Ekspresi logika</h2><code className="logic-formula">{meta.expression}</code><p>{meta.description}</p></section>
      </aside>
    </div>
    <div className="reading-note"><h2>Contoh sehari-hari</h2><p>{meta.analogy}</p></div>
  </section>
}
