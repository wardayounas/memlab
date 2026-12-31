import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AllocationPreview, ReplacementPreview, TranslationPreview } from '../components/Previews.jsx';
import { algorithmName, formatDate, MODULES, plural } from '../utils/labels';
import { useScenarios } from '../utils/scenarios.jsx';

const CARDS = [
  ['allocation', 'Place processes with First, Best, Worst or Next Fit and watch holes split and merge.', AllocationPreview],
  ['paging', 'Follow a logical address through the TLB and page table.', TranslationPreview],
  ['replacement', 'Run a reference string through FIFO, LRU, Optimal or Clock and see every hit and fault.', ReplacementPreview]
];

export default function DashboardPage() {
  const { scenarios, error, remove } = useScenarios();
  const [confirming, setConfirming] = useState(null);

  return (
    <div className="dashboard">
      <h1>What do you want to run?</h1>
      <div className="starts">
        {CARDS.map(([module, text, Preview]) => (
          <Link key={module} to={MODULES[module].path} className="glass start">
            <h2>{MODULES[module].title}<span className="start-action">Open <ArrowRight aria-hidden="true" /></span></h2>
            <p>{text}</p>
            <Preview />
          </Link>
        ))}
      </div>

      <h2>Saved scenarios</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {!scenarios && !error && <p role="status">Loading your scenarios…</p>}
      {scenarios?.length === 0 && (
        <p className="empty">Nothing saved yet. Run a workload in any workspace and press Save to keep it here.</p>
      )}
      {scenarios?.length > 0 && (
        <ul className="scenario-list glass">
          {scenarios.map(({ id, name, module, algorithm, runs, updated_at }) => (
            <li key={id}>
              <Link to={`${MODULES[module].path}?scenario=${id}`}>{name}</Link>
              <span>{[MODULES[module].title, algorithmName(module, algorithm)].filter(Boolean).join(', ')}</span>
              <span>{plural(runs, 'run')}</span>
              <time dateTime={updated_at}>{formatDate(updated_at)}</time>
              {confirming === id ? (
                <span className="confirm">
                  <button className="danger" onClick={() => remove(id)}>Delete</button>
                  <button onClick={() => setConfirming(null)}>Keep</button>
                </span>
              ) : (
                <button className="small" aria-label={`Delete ${name}`} onClick={() => setConfirming(id)}>
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
