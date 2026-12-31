import { useState } from 'react';
import { algorithmName, formatDate, summarise } from '../utils/labels';
import Scroll from './Scroll.jsx';

export default function SavePanel({ module, scenario, runs, busy, onSave, onNew, onOpenRun }) {
  const [name, setName] = useState(scenario?.name ?? '');

  function submit(event) {
    event.preventDefault();
    onSave(name.trim());
  }

  return (
    <div className="save">
      <form onSubmit={submit}>
        <label>
          Scenario name
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required pattern=".*\S.*" />
        </label>
        <button disabled={Boolean(busy)}>{busy === 'save' ? 'Saving…' : scenario ? 'Save run' : 'Save'}</button>
      </form>

      {scenario && (
        <>
          <h2>Saved runs</h2>
          <Scroll className="runs">
            <ul>
              {runs.map((run) => (
                <li key={run.id}>
                  <button disabled={Boolean(busy)} onClick={() => onOpenRun(run.id)}>
                    {[algorithmName(module, run.algorithm), summarise(module, run.summary)].filter(Boolean).join(': ')}
                    <time dateTime={run.created_at}>{formatDate(run.created_at)}</time>
                  </button>
                </li>
              ))}
            </ul>
          </Scroll>
          <button onClick={onNew}>Continue as a new scenario</button>
        </>
      )}
    </div>
  );
}
