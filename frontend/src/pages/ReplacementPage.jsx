import { Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Badge from '../components/Badge.jsx';
import EvictionOrder from '../components/EvictionOrder.jsx';
import FrameSweep from '../components/FrameSweep.jsx';
import Scroll from '../components/Scroll.jsx';
import Stats from '../components/Stats.jsx';
import Workspace from '../components/Workspace.jsx';
import { algorithmName, plural } from '../utils/labels';
import { usePhone } from '../utils/usePhone';

const MAX_FILE = 20000;

const columns = [
  { title: 'Page', value: (step) => step.page },
  { title: 'Result', value: (step) => <Badge tone={step.hit ? 'good' : 'bad'}>{step.hit ? 'hit' : 'fault'}</Badge> },
  { title: 'Evicted', value: (step) => step.evicted ?? '' },
  { title: 'Frames', value: (step) => step.frames.map((frame) => frame?.page ?? '-').join(' ') }
];

const frameDetail = {
  fifo: (frame) => `loaded at step ${frame.loadedAt}`,
  lru: (frame) => `last used at step ${frame.lastUsed}`,
  optimal: (frame) => (frame.nextUse ? `next used at step ${frame.nextUse}` : 'never used again'),
  clock: (frame) => `reference bit ${frame.referenceBit}`
};

function Form({ draft, onChange }) {
  const [error, setError] = useState('');

  async function upload(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE) return setError('That file is too large for a reference string.');
    const references = (await file.text()).trim();
    if (!/^[\d\s,;]+$/.test(references)) return setError('The file should contain only page numbers.');
    setError('');
    onChange({ references });
  }

  return (
    <>
      <label>
        Frames
        <input inputMode="numeric" value={draft.frames} onChange={(event) => onChange({ frames: event.target.value })} />
      </label>
      <label>
        Reference string
        <textarea rows={4} value={draft.references} onChange={(event) => onChange({ references: event.target.value })} />
        <small>Page numbers separated by spaces or commas.</small>
      </label>
      <label className="upload">
        <Upload aria-hidden="true" /> Upload a .txt or .csv file
        <input type="file" accept=".txt,.csv,text/plain,text/csv" className="sr-only" onChange={upload} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

function View({ trace, index, onSelect }) {
  const grid = useRef(null);
  const phone = usePhone();
  const { steps, algorithm, frames } = trace;
  const step = steps[index];

  useEffect(() => {
    const cell = grid.current.querySelector('.current');
    if (phone) grid.current.scrollTop = cell.offsetTop - grid.current.clientHeight / 2;
    else grid.current.scrollLeft = cell.offsetLeft - grid.current.clientWidth / 2;
  }, [index, trace, phone]);

  const columnClass = (i) => (i === index ? 'current' : i > index ? 'later' : '');

  return (
    <>
      <ul className="frames">
        {step.frames.map((frame, slot) => (
          <li key={slot} className={step.slot !== slot ? '' : step.hit ? 'hit' : 'loaded'}>
            <span>Frame {slot}</span>
            {frame ? <b key={frame.page}>{frame.page}</b> : <span className="vacant">empty</span>}
            <small>{frame && frameDetail[algorithm](frame)}</small>
            {step.slot === slot && step.evicted !== null && <small>replaced page {step.evicted}</small>}
          </li>
        ))}
      </ul>

      <EvictionOrder algorithm={algorithm} steps={steps} index={index} />

      <Scroll className="frame-scroll" ref={grid}>
        <table className="frame-grid">
          <thead>
            <tr>
              <th scope="row">Page</th>
              {steps.map(({ page }, i) => (
                <th key={i} scope="col" className={columnClass(i)}>
                  <button aria-label={`Step ${i + 1}, page ${page}`} onClick={() => onSelect(i)}>{page}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: frames }, (_, slot) => (
              <tr key={slot}>
                <th scope="row">Frame {slot}</th>
                {steps.map((item, i) => (
                  <td key={i} className={`${columnClass(i)} ${item.slot === slot ? (item.hit ? 'hit' : 'loaded') : ''}`}>
                    {i <= index && item.frames[slot]?.page}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="outcome">
              <th scope="row">Result</th>
              {steps.map((item, i) => (
                <td key={i} className={`${columnClass(i)} ${item.hit ? 'is-hit' : 'is-fault'}`}>
                  {i <= index && (item.hit ? 'hit' : 'fault')}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </Scroll>

      <Stats
        items={[
          ['Hits so far', step.hits],
          ['Faults so far', step.faults],
          ['Hit ratio so far', `${Math.round((step.hits / step.step) * 100)}%`],
          ['Faults, whole run', trace.summary.faults]
        ]}
      />
    </>
  );
}

function Compare({ traces, points, sweptWith, workload, selected, onSelect }) {
  const total = workload.references.length;
  const fewest = Math.min(...traces.map((trace) => trace.summary.faults));

  return (
    <>
      <table className="fault-bars">
        <caption>Page faults with {plural(workload.frames, 'frame')}, {plural(total, 'reference')}</caption>
        <tbody>
          {traces.map((trace) => {
            const { faults } = trace.summary;
            return (
              <tr key={trace.algorithm} className={trace.algorithm === selected ? 'current' : ''}>
                <th scope="row">{algorithmName('replacement', trace.algorithm)}</th>
                <td className="bar-cell">
                  <span className="bar" style={{ width: `${(faults / total) * 85}%` }} />
                  <b>{faults}</b>
                  {faults === fewest && <small>fewest</small>}
                </td>
                <td><button className="small" onClick={() => onSelect(trace.algorithm)}>Show steps</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <FrameSweep points={points} algorithm={algorithmName('replacement', sweptWith)} />
    </>
  );
}

export default function ReplacementPage() {
  return <Workspace module="replacement" Form={Form} View={View} Compare={Compare} columns={columns} />;
}
