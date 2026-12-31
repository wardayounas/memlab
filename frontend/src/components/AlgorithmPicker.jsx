import { ALGORITHMS } from '../utils/labels';

export default function AlgorithmPicker({ module, value, onChange }) {
  return (
    <fieldset className="picker">
      <legend>Algorithm</legend>
      {Object.entries(ALGORITHMS[module]).map(([id, name]) => (
        <label key={id}>
          <input type="radio" name="algorithm" checked={value === id} onChange={() => onChange(id)} />
          {name}
        </label>
      ))}
    </fieldset>
  );
}
