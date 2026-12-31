import { X } from 'lucide-react';
import { useState } from 'react';
import { parseOperation } from '../utils/drafts';
import Scroll from './Scroll.jsx';
import Segmented from './Segmented.jsx';

export default function AllocationForm({ draft, onChange }) {
  const [entry, setEntry] = useState({ type: 'allocate', process: '', size: '' });
  const [error, setError] = useState('');
  const { operations } = draft;

  function add(event) {
    event.preventDefault();
    try {
      onChange({ operations: [...operations, parseOperation(entry)] });
      setEntry({ ...entry, process: '', size: '' });
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="field">
        <h2>Memory at the start</h2>
        <Segmented
          label="Memory at the start"
          options={{ empty: 'Empty', layout: 'Custom' }}
          value={draft.start}
          onChange={(start) => onChange({ start })}
        />
      </div>
      {draft.start === 'empty' ? (
        <label>
          Size in KB
          <input inputMode="numeric" value={draft.memorySize} onChange={(event) => onChange({ memorySize: event.target.value })} />
        </label>
      ) : (
        <label>
          Blocks in order
          <textarea rows={3} value={draft.layout} onChange={(event) => onChange({ layout: event.target.value })} />
          <small>A number is a hole. Use OS:50 for a block already in use.</small>
        </label>
      )}

      <div className="field">
        <h2>Operations</h2>
        <Scroll className="operations">
          <ol>
            {operations.map((operation, i) => (
              <li key={i}>
                <span>
                  {operation.type === 'free' ? `Free ${operation.process}` : `Allocate ${operation.process}, ${operation.size} KB`}
                </span>
                <button
                  className="icon"
                  aria-label={`Remove operation ${i + 1}`}
                  onClick={() => onChange({ operations: operations.filter((_, j) => j !== i) })}
                >
                  <X />
                </button>
              </li>
            ))}
          </ol>
        </Scroll>
        <form className="add-operation" onSubmit={add}>
          <select aria-label="Operation" value={entry.type} onChange={(event) => setEntry({ ...entry, type: event.target.value })}>
            <option value="allocate">Allocate</option>
            <option value="free">Free</option>
          </select>
          <input aria-label="Process" placeholder="P1" value={entry.process} onChange={(event) => setEntry({ ...entry, process: event.target.value })} />
          <input
            aria-label="Size in KB"
            placeholder="KB"
            inputMode="numeric"
            value={entry.size}
            disabled={entry.type === 'free'}
            onChange={(event) => setEntry({ ...entry, size: event.target.value })}
          />
          <button>Add</button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </>
  );
}
