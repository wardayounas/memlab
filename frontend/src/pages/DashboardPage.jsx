import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { algorithmName, formatDate, MODULES, plural } from '../utils/labels';

const INTRO = {
  allocation: 'Place processes in memory with First, Best, Worst or Next Fit and watch holes split and merge.',
  paging: 'Follow a logical address through the TLB and page table to its physical address.',
  replacement: 'Run a reference string through FIFO, LRU, Optimal or Clock and see every hit and fault.'
};

export default function DashboardPage() {
  const [scenarios, setScenarios] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('GET', '/scenarios')
      .then((data) => setScenarios(data.scenarios))
      .catch((err) => setError(err.message));
  }, []);

  async function remove(id) {
    setError('');
    try {
      await api('DELETE', `/scenarios/${id}`);
      setScenarios(scenarios.filter((scenario) => scenario.id !== id));
    } catch (err) {
      setError(err.message);
    }
    setConfirming(null);
  }

  return (
    <div className="dashboard">
      <h1>Start an experiment</h1>
      <div className="starts">
        {Object.entries(MODULES).map(([module, { title, path }]) => (
          <Link key={module} to={path} className="panel start">
            <h2>{title}</h2>
            <p>{INTRO[module]}</p>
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
        <ul className="scenario-list panel">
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
                <button className="link" aria-label={`Delete ${name}`} onClick={() => setConfirming(id)}>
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
