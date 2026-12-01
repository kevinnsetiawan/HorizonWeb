import { useState } from 'react'
import { Cpu, Lightbulb, Sparkles } from 'lucide-react'
import { evaluateGate, GATE_METADATA, type GateType } from '../algorithms/logicGates'
import { LogicScene3D } from './three/LogicScene3D'

export function LogicGateLab() {
  const [gate, setGate] = useState<GateType>('AND')
  const [inputA, setInputA] = useState(false)
  const [inputB, setInputB] = useState(false)

  const meta = GATE_METADATA[gate]
  const result = evaluateGate(gate, inputA, inputB)

  return (
    <section aria-labelledby="logic-heading" className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="logic-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
            Sandbox Gerbang Logika Digital
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Ubah sakelar input biner (0 / 1) untuk melihat aliran sinyal listrik dan tabel kebenaran secara langsung.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih gerbang logika">
          {(Object.keys(GATE_METADATA) as GateType[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={gate === key}
              onClick={() => setGate(key)}
              className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                gate === key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {key === 'HALF_ADDER' ? 'Half-Adder' : key}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Interactive Circuit Diagram */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1 font-mono text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Cpu className="h-3.5 w-3.5" /> {meta.expression}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Klik tombol A / B untuk mengubah sinyal
            </span>
          </div>

          {/* 3D PCB Circuit Stage */}
          <LogicScene3D
            gate={gate}
            inputsCount={meta.inputs}
            hasCarry={meta.hasCarry}
            inputA={inputA}
            inputB={inputB}
            output={result.output}
            carry={result.carry}
            onToggleA={() => setInputA((p) => !p)}
            onToggleB={() => setInputB((p) => !p)}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-950/60">
            {/* Accessible Input Switches */}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                aria-pressed={inputA}
                onClick={() => setInputA((p) => !p)}
                className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition ${
                  inputA
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-200'
                    : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <span className="font-mono text-sm font-bold">Input A</span>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-sm font-extrabold ${
                    inputA ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                  }`}
                >
                  {inputA ? '1 (ON)' : '0 (OFF)'}
                </span>
              </button>

              {meta.inputs === 2 && (
                <button
                  type="button"
                  aria-pressed={inputB}
                  onClick={() => setInputB((p) => !p)}
                  className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition ${
                    inputB
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-200'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <span className="font-mono text-sm font-bold">Input B</span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-sm font-extrabold ${
                      inputB ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {inputB ? '1 (ON)' : '0 (OFF)'}
                  </span>
                </button>
              )}
            </div>

            {/* Output LEDs */}
            <div className="flex flex-wrap gap-3">
              <div
                className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 ${
                  result.output
                    ? 'border-emerald-500 bg-emerald-500 text-white shadow-lg shadow-emerald-500/25'
                    : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <Lightbulb className="h-5 w-5" />
                <div>
                  <div className="text-[11px] font-semibold uppercase opacity-80">
                    {meta.hasCarry ? 'Sum (S)' : 'Output (Y)'}
                  </div>
                  <div className="font-mono text-base font-extrabold">
                    {result.output ? '1 (HIGH)' : '0 (LOW)'}
                  </div>
                </div>
              </div>

              {meta.hasCarry && (
                <div
                  className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 ${
                    result.carry
                      ? 'border-amber-500 bg-amber-500 text-white shadow-lg shadow-amber-500/25'
                      : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <Lightbulb className="h-5 w-5" />
                  <div>
                    <div className="text-[11px] font-semibold uppercase opacity-80">Carry (C)</div>
                    <div className="font-mono text-base font-extrabold">
                      {result.carry ? '1 (HIGH)' : '0 (LOW)'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/40">
            <div className="flex items-center gap-2 text-sm font-bold text-indigo-950 dark:text-indigo-200">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Analogi Dunia Nyata
            </div>
            <p className="mt-1 text-sm text-indigo-900/90 dark:text-indigo-200/90">{meta.analogy}</p>
          </div>
        </div>

        {/* Truth Table */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Tabel Kebenaran (Live)
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{meta.description}</p>

          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-center font-mono text-sm">
              <thead className="bg-slate-100 text-xs uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th className="py-2.5">A</th>
                  {meta.inputs === 2 && <th className="py-2.5">B</th>}
                  <th className="py-2.5">{meta.hasCarry ? 'Sum' : 'Out'}</th>
                  {meta.hasCarry && <th className="py-2.5">Carry</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {meta.truthTable.map((row, idx) => {
                  const isActive =
                    row.a === Number(inputA) &&
                    (meta.inputs === 1 || row.b === Number(inputB))

                  return (
                    <tr
                      key={idx}
                      className={
                        isActive
                          ? 'bg-indigo-600 font-bold text-white'
                          : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }
                    >
                      <td className="py-2.5">{row.a}</td>
                      {meta.inputs === 2 && <td className="py-2.5">{row.b}</td>}
                      <td className="py-2.5">{row.out}</td>
                      {meta.hasCarry && <td className="py-2.5">{row.carry}</td>}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}
