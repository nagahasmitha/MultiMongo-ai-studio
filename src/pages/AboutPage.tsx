const WORKFLOW_STEPS = [
  {
    step: '01. Speak or Type',
    description:
      'Anyone can talk using the microphone or type in Tamil, Hindi, Telugu, Malayalam, or English—no coding or English knowledge required.',
  },
  {
    step: '02. English Translation',
    description:
      'The system detects the spoken or typed language and first shows a clear English translation along with a friendly summary.',
  },
  {
    step: '03. MongoDB Code & Output',
    description:
      'Generates safe read-only MongoDB code matched to the exact database schema, executes it against the selected dataset, and displays the results.',
  },
  {
    step: '04. Listen & Save History',
    description:
      'Reads the answer aloud for easy understanding and saves the original request, translation, code, and output in persistent history.',
  },
];

const PLANNED_PHASES = [
  {
    phase: 'Phase 1 — Dashboard & Explorer',
    scope: 'Responsive dark navy & purple workspace with 6 domain databases and 22 collections.',
    state: 'Active',
  },
  {
    phase: 'Phase 2 — Multilingual Voice & Translation',
    scope: 'Voice input, transcription, and translation for Tamil, Hindi, Telugu, Malayalam, and English.',
    state: 'Active',
  },
  {
    phase: 'Phase 3 — Code Generation & Safe Execution',
    scope: 'Automated MongoDB query drafting, read-only execution engine, and audio answer playback.',
    state: 'Active',
  },
  {
    phase: 'Phase 4 — Saved History & Benchmarks',
    scope: 'Persistent query history with one-click reload and prompting strategy evaluation suite.',
    state: 'Active',
  },
];

export function AboutPage() {
  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
          About MultiMongo AI
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
          MultiMongo AI makes databases accessible to everyone—including people who cannot
          write code or read English. Users simply speak or type what they need in Tamil,
          Hindi, Telugu, Malayalam, or English.
        </p>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          Each request flows through four clear steps: English translation, generated
          MongoDB code, real query output from the 6 sample databases, and automatic
          saving to history with optional voice read-aloud.
        </p>
      </section>

      <section className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-100">Planned Architecture Flow</h2>
        <p className="mt-1 text-xs text-slate-400">
          Four-stage pipeline from natural-language question to verified query benchmark
        </p>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {WORKFLOW_STEPS.map((item, index) => (
            <div
              key={item.step}
              className={`${
                index > 0 ? 'border-t border-[#1E2A4A] pt-5 md:border-t-0 md:pt-0 xl:border-l xl:pl-6' : ''
              }`}
            >
              <h3 className="text-sm font-semibold text-violet-200">{item.step}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] lg:col-span-7">
          <div className="border-b border-[#1E2A4A] p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-100">Implementation Roadmap</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Staged rollout from interface layout to full backend integration
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#1E2A4A] text-xs font-medium text-slate-400">
                  <th className="px-6 py-3">Milestone</th>
                  <th className="px-4 py-3">Scope</th>
                  <th className="px-6 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2A4A]">
                {PLANNED_PHASES.map((row) => (
                  <tr key={row.phase}>
                    <td className="px-6 py-4 text-xs font-medium text-slate-100 whitespace-nowrap">
                      {row.phase}
                    </td>
                    <td className="px-4 py-4 text-xs leading-relaxed text-slate-400">
                      {row.scope}
                    </td>
                    <td
                      className={`px-6 py-4 text-right text-xs font-medium whitespace-nowrap ${
                        row.state === 'Active' ? 'text-violet-300' : 'text-slate-400'
                      }`}
                    >
                      {row.state}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-100">Frontend Stack</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Technologies powering this responsive preview
          </p>

          <dl className="mt-5 divide-y divide-[#1E2A4A] text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-xs text-slate-400">UI Framework</dt>
              <dd className="font-mono text-xs text-slate-200">React 19 + TypeScript</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-xs text-slate-400">Styling</dt>
              <dd className="font-mono text-xs text-slate-200">Tailwind CSS v4</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-xs text-slate-400">Data Visualization</dt>
              <dd className="font-mono text-xs text-slate-200">Recharts</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-xs text-slate-400">Icons</dt>
              <dd className="font-mono text-xs text-slate-200">Lucide React</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-xs text-slate-400">Data Source</dt>
              <dd className="font-mono text-xs text-violet-300">Sample Placeholder Data</dd>
            </div>
          </dl>

          <div className="mt-auto border-t border-[#1E2A4A] pt-4">
            <p className="text-xs leading-relaxed text-slate-400">
              All query previews, documents, and benchmark numbers run strictly client-side
              so you can explore the complete workflow before wiring backend services.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
