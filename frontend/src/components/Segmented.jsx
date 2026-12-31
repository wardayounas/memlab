export default function Segmented({ label, options, value, onChange, disabled }) {
  const entries = Object.entries(options);
  const position = entries.findIndex(([id]) => id === value);

  return (
    <fieldset className="segmented" disabled={disabled} style={{ '--count': entries.length, '--position': position }}>
      <legend className="sr-only">{label}</legend>
      <span className="segmented-thumb" />
      {entries.map(([id, name]) => (
        <label key={id}>
          <input type="radio" name={label} className="sr-only" checked={id === value} onChange={() => onChange(id)} />
          {name}
        </label>
      ))}
    </fieldset>
  );
}
