import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../utils/api';
import { drafts } from '../utils/drafts';
import { examples } from '../utils/examples';
import { ALGORITHMS, MODULES } from '../utils/labels';
import { useScenarios } from '../utils/scenarios.jsx';
import { usePhone } from '../utils/usePhone';
import PhoneTabs from './PhoneTabs.jsx';
import SavePanel from './SavePanel.jsx';
import Segmented from './Segmented.jsx';
import StepPlayer from './StepPlayer.jsx';
import StepTable from './StepTable.jsx';

export default function Workspace({ module, Form, View, Compare, columns }) {
  const { toDraft, toWorkload } = drafts[module];
  const { refresh } = useScenarios();
  const [params, setParams] = useSearchParams();
  const scenarioId = params.get('scenario');

  const [draft, setDraft] = useState(() => toDraft(Object.values(examples[module])[0]));
  const [scenario, setScenario] = useState(null);
  const [runs, setRuns] = useState([]);
  const [result, setResult] = useState(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [comparison, setComparison] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState('result');
  const phone = usePhone();
  const stage = useRef(null);

  function show(workload, trace) {
    setResult({ workload, trace });
    setPlaying(false);
    setIndex(0);
  }

  async function attempt(name, work) {
    setBusy(name);
    setError('');
    try {
      await work();
    } catch (err) {
      setError(err.message);
      setTab('setup');
    } finally {
      setBusy('');
    }
  }

  const simulate = (nextDraft, play = false) =>
    attempt('run', async () => {
      const workload = toWorkload(nextDraft);
      const { trace } = await api('POST', '/simulations', { workload });
      setComparison(null);
      show(workload, trace);
      setPlaying(play);
      setTab('result');
    });

  function openExample(name) {
    const next = toDraft(examples[module][name]);
    setDraft(next);
    simulate(next);
  }

  async function openRun(id, runId) {
    const { run } = await api('GET', `/scenarios/${id}/runs/${runId}`);
    setDraft(toDraft(run.workload));
    setComparison(null);
    show(run.workload, run.trace);
    setTab('result');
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
      if (!result) simulate(draft);
      return;
    }
    if (String(scenario?.id) === scenarioId) return;
    attempt('load', async () => {
      const data = await loadScenario(scenarioId);
      setDraft(toDraft(data.scenario.workload));
      if (data.runs[0]) await openRun(scenarioId, data.runs[0].id);
    });
  }, [scenarioId]);

  useEffect(() => {
    if (phone) window.scrollTo(0, 0);
  }, [tab]);

  function run() {
    simulate(draft, true);
    if (stage.current.getBoundingClientRect().top < 0) stage.current.scrollIntoView();
  }

  const chooseAlgorithm = (algorithm) =>
    attempt('run', async () => {
      const next = { ...draft, algorithm };
      const workload = toWorkload(next);
      const known = !changed && comparison?.traces.find((trace) => trace.algorithm === algorithm);
      const trace = known || (await api('POST', '/simulations', { workload })).trace;
      if (changed) setComparison(null);
      setDraft(next);
      setResult({ workload, trace });
      setIndex(Math.min(index, trace.steps.length - 1));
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
      await Promise.all([loadScenario(id), refresh()]);
      setComparison(null);
      show(stored.workload, stored.trace);
      setParams({ scenario: id }, { replace: true });
    });

  function openTab(name) {
    setTab(name);
    if (name === 'compare' && !comparison) compare();
  }

  function openStep(i) {
    setIndex(i);
    setTab('result');
  }

  function showSteps(algorithm) {
    chooseAlgorithm(algorithm);
    setTab('result');
    stage.current.scrollIntoView({ behavior: 'smooth' });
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
  const part = (name, classes) => `${classes} ${tab === name ? '' : 'parked'}`;

  return (
    <div className="workspace" data-tab={tab}>
      <header className="workspace-head">
        <h1>{scenario?.name ?? MODULES[module].title}</h1>
        <div className="chips" aria-label="Examples">
          <span>Try</span>
          {Object.keys(examples[module]).map((name) => (
            <button key={name} disabled={Boolean(busy)} onClick={() => openExample(name)}>{name}</button>
          ))}
        </div>
      </header>

      <div className="stage" ref={stage}>
        {!trace && (
          <div className="glass empty-stage" role="status">{busy ? 'Loading…' : 'Press Run to see each step.'}</div>
        )}
        {trace && (
          <section className={part('result', 'glass simulation')} aria-label="Simulation">
            {ALGORITHMS[module] && (
              <Segmented label="Algorithm" options={ALGORITHMS[module]} value={trace.algorithm} onChange={chooseAlgorithm} />
            )}
            <StepPlayer
              count={trace.steps.length}
              index={index}
              playing={playing}
              onPlaying={setPlaying}
              onChange={setIndex}
            />
            {changed && <p className="notice">The workload has changed. Press Run to update this result.</p>}
            <p className="explanation" aria-live="polite">
              <span key={`${trace.algorithm}-${index}`}>{step.explanation}</span>
            </p>
            <View trace={trace} workload={result.workload} index={index} onSelect={setIndex} />
          </section>
        )}
        {trace && Compare && (
          <section className={part('compare', 'glass')} aria-label="Comparison">
            <div className="section-head">
              <h2>Same workload, every algorithm</h2>
              <button onClick={compare} disabled={Boolean(busy)}>{busy === 'compare' ? 'Comparing…' : 'Compare'}</button>
            </div>
            {comparison && (
              <Compare {...comparison} workload={result.workload} selected={trace.algorithm} onSelect={showSteps} />
            )}
          </section>
        )}
        {trace && (
          <section className={part('steps', 'glass')} aria-label="All steps">
            <h2>All steps</h2>
            <StepTable steps={trace.steps} index={index} columns={columns} onSelect={openStep} />
          </section>
        )}
      </div>

      <section className={part('setup', 'setup glass')} aria-label="Workload">
        <Form draft={draft} onChange={(fields) => setDraft({ ...draft, ...fields })} />
        <button className="primary" onClick={run} disabled={Boolean(busy)}>{busy === 'run' ? 'Running…' : 'Run'}</button>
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

      <PhoneTabs tabs={['setup', 'result', ...(Compare ? ['compare'] : []), 'steps']} active={tab} onChange={openTab} />
    </div>
  );
}
