import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../utils/api';
import { drafts } from '../utils/drafts';
import { examples } from '../utils/examples';
import { algorithmName, MODULES } from '../utils/labels';
import SavePanel from './SavePanel.jsx';
import StepPlayer from './StepPlayer.jsx';
import StepTable from './StepTable.jsx';

export default function Workspace({ module, Form, View, Compare, columns }) {
  const { toDraft, toWorkload } = drafts[module];
  const [params, setParams] = useSearchParams();
  const scenarioId = params.get('scenario');

  const [draft, setDraft] = useState(() => toDraft(Object.values(examples[module])[0]));
  const [scenario, setScenario] = useState(null);
  const [runs, setRuns] = useState([]);
  const [result, setResult] = useState(null);
  const [index, setIndex] = useState(0);
  const [comparison, setComparison] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const stage = useRef(null);

  function show(workload, trace) {
    setResult({ workload, trace });
    setIndex(0);
  }

  function open(workload) {
    setDraft(toDraft(workload));
    setComparison(null);
    setError('');
  }

  async function attempt(name, work) {
    setBusy(name);
    setError('');
    try {
      await work();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function openRun(id, runId) {
    const { run } = await api('GET', `/scenarios/${id}/runs/${runId}`);
    open(run.workload);
    show(run.workload, run.trace);
  }

  async function loadScenario(id) {
    const data = await api('GET', `/scenarios/${id}`);
    setScenario(data.scenario);
    setRuns(data.runs);
    return data;
  }

  useEffect(() => {
    if (!scenarioId) {
      setScenario(null);
      setRuns([]);
      return;
    }
    if (String(scenario?.id) === scenarioId) return;
    attempt('load', async () => {
      const data = await loadScenario(scenarioId);
      open(data.scenario.workload);
      if (data.runs[0]) await openRun(scenarioId, data.runs[0].id);
    });
  }, [scenarioId]);

  useEffect(() => {
    if (!result) return;
    const { top } = stage.current.getBoundingClientRect();
    if (top < 0 || top > window.innerHeight / 2) stage.current.scrollIntoView();
  }, [result]);

  const run = () =>
    attempt('run', async () => {
      const workload = toWorkload(draft);
      const { trace } = await api('POST', '/simulations', { workload });
      setComparison(null);
      show(workload, trace);
    });

  const compare = () =>
    attempt('compare', async () => {
      const { workload } = result;
      const [{ traces }, sweep] = await Promise.all([
        api('POST', '/simulations/compare', { workload }),
        module === 'replacement' ? api('POST', '/simulations/sweep', { workload }) : null
      ]);
      setComparison({ traces, points: sweep?.points, sweptWith: workload.algorithm });
    });

  const save = (name) =>
    attempt('save', async () => {
      const workload = toWorkload(draft);
      const saved = scenario
        ? await api('PUT', `/scenarios/${scenario.id}`, { name, workload })
        : await api('POST', '/scenarios', { name, workload });
      const { id } = saved.scenario;
      const { run: stored } = await api('POST', `/scenarios/${id}/runs`);
      await loadScenario(id);
      setComparison(null);
      show(stored.workload, stored.trace);
      setParams({ scenario: id }, { replace: true });
    });

  function pickTrace(trace) {
    setDraft({ ...draft, algorithm: trace.algorithm });
    show({ ...result.workload, algorithm: trace.algorithm }, trace);
  }

  let changed = false;
  if (result) {
    try {
      changed = JSON.stringify(toDraft(toWorkload(draft))) !== JSON.stringify(toDraft(result.workload));
    } catch {
      changed = true;
    }
  }

  const trace = result?.trace;
  const step = trace?.steps[index];

  return (
    <div className="workspace">
      <section className="inputs panel" aria-label="Workload">
        <h1>{scenario?.name ?? MODULES[module].title}</h1>
        <label>
          Example
          <select value="" onChange={(event) => open(examples[module][event.target.value])}>
            <option value="" disabled>Load an example…</option>
            {Object.keys(examples[module]).map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <Form draft={draft} onChange={(fields) => setDraft({ ...draft, ...fields })} />
        <button className="primary" onClick={run} disabled={Boolean(busy)}>
          {busy === 'run' ? 'Running…' : 'Run'}
        </button>
        {error && <p className="error" role="alert">{error}</p>}
        <SavePanel
          key={scenario?.id ?? 'new'}
          module={module}
          scenario={scenario}
          runs={runs}
          busy={busy}
          onSave={save}
          onNew={() => setParams({}, { replace: true })}
          onOpenRun={(runId) => attempt('load', () => openRun(scenario.id, runId))}
        />
      </section>

      <div className="stage" ref={stage}>
        {!trace && (
          <div className="panel empty-stage" role="status">
            {busy === 'load' ? 'Loading the saved run…' : 'Press Run to see each step and the reason behind it.'}
          </div>
        )}
        {trace && (
          <>
            <section className="panel" aria-label="Simulation">
              <StepPlayer
                title={algorithmName(module, trace.algorithm) || MODULES[module].title}
                count={trace.steps.length}
                index={index}
                onChange={setIndex}
              />
              {changed && <p className="notice">The workload has changed. Press Run to update this result.</p>}
              <p className="explanation" aria-live="polite">{step.explanation}</p>
              <View trace={trace} workload={result.workload} index={index} onSelect={setIndex} />
            </section>

            {Compare && (
              <section className="panel" aria-label="Comparison">
                <div className="section-head">
                  <h2>Same workload, every algorithm</h2>
                  <button onClick={compare} disabled={Boolean(busy)}>
                    {busy === 'compare' ? 'Comparing…' : 'Compare'}
                  </button>
                </div>
                {comparison && (
                  <Compare {...comparison} workload={result.workload} selected={trace.algorithm} onSelect={pickTrace} />
                )}
              </section>
            )}

            <section className="panel" aria-label="All steps">
              <h2>All steps</h2>
              <StepTable steps={trace.steps} index={index} columns={columns} onSelect={setIndex} />
            </section>
          </>
        )}
      </div>
    </div>
  );
}
