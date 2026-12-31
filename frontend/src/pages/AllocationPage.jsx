import AllocationForm from '../components/AllocationForm.jsx';
import Badge from '../components/Badge.jsx';
import MemoryMap, { colourOf } from '../components/MemoryMap.jsx';
import Stats from '../components/Stats.jsx';
import Workspace from '../components/Workspace.jsx';
import { algorithmName } from '../utils/labels';

const TONES = { allocated: 'good', freed: 'good', failed: 'bad', rejected: 'neutral' };

const columns = [
  { title: 'Operation', value: (step) => (step.type === 'free' ? `Free ${step.process}` : `Allocate ${step.process}, ${step.size} KB`) },
  { title: 'Result', value: (step) => <Badge tone={TONES[step.result]}>{step.result}</Badge> },
  { title: 'Free', value: (step) => step.stats.totalFree },
  { title: 'Fragmented', value: (step) => step.stats.externalFragmentation }
];

function View({ trace, index }) {
  const step = trace.steps[index];
  const before = index === 0 ? trace.initial : trace.steps[index - 1];
  const colour = colourOf(trace);
  const chosen = step.result === 'allocated' ? step.start : null;
  const notes = new Map(
    (step.examined ?? []).map((hole) => {
      const picked = chosen === hole.start;
      return [hole.start, picked ? 'chosen' : hole.fits ? 'fits' : 'too small'];
    })
  );

  return (
    <>
      <div className="memory-pair">
        <MemoryMap
          key={`${trace.algorithm}-${index}`}
          title="Before"
          blocks={before.blocks}
          colour={colour}
          notes={notes}
          cursor={trace.algorithm === 'next_fit' ? before.cursor ?? 0 : undefined}
        />
        <MemoryMap
          title="After"
          size="large"
          blocks={step.blocks}
          colour={colour}
          active={step.result === 'allocated' || step.result === 'freed' ? step.start : undefined}
        />
      </div>
      <Stats
        items={[
          ['Total free', `${step.stats.totalFree} KB`],
          ['Largest hole', `${step.stats.largestHole} KB`],
          ['External fragmentation', `${step.stats.externalFragmentation} KB`],
          ['Failed allocations', step.stats.failures]
        ]}
      />
    </>
  );
}

function Compare({ traces, selected, onSelect }) {
  const fewest = Math.min(...traces.map((trace) => trace.summary.failures));

  return (
    <ul className="compare">
      {traces.map((trace) => {
        const { failures, externalFragmentation, largestHole } = trace.summary;
        return (
          <li key={trace.algorithm} className={trace.algorithm === selected ? 'current' : ''}>
            <div className="compare-head">
              <h3>{algorithmName('allocation', trace.algorithm)}</h3>
              <Badge tone={failures === fewest ? 'good' : 'bad'}>
                {failures === 0 ? 'everything placed' : `${failures} failed`}
              </Badge>
              <span>{externalFragmentation} KB fragmented, largest hole {largestHole} KB</span>
              <button className="small" onClick={() => onSelect(trace.algorithm)}>Show steps</button>
            </div>
            <MemoryMap size="small" blocks={trace.steps[trace.steps.length - 1].blocks} colour={colourOf(trace)} />
          </li>
        );
      })}
    </ul>
  );
}

export default function AllocationPage() {
  return <Workspace module="allocation" Form={AllocationForm} View={View} Compare={Compare} columns={columns} />;
}
