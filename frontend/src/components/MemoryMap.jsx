const COLOURS = 8;

export function colourOf(trace) {
  const system = new Set(trace.initial.blocks.map((block) => block.process));
  const names = [...new Set(trace.steps.map((step) => step.process))].filter((name) => !system.has(name));
  return (process) => {
    const position = names.indexOf(process);
    return position >= 0 && position < COLOURS ? `colour-${position + 1}` : 'system';
  };
}

export default function MemoryMap({ title, blocks, colour, notes = {}, cursor }) {
  const last = blocks[blocks.length - 1];
  const total = last.start + last.size;
  const percent = (value) => `${(value / total) * 100}%`;

  return (
    <figure className="memory">
      {title && <figcaption>{title}</figcaption>}
      <div className="memory-strip" role="list" aria-label={title ?? 'Memory'}>
        {blocks.map(({ start, size, process }) => {
          const note = notes[start];
          const text = `${process ?? 'Hole'}, ${size} KB, address ${start} to ${start + size - 1}${note ? `, ${note}` : ''}`;
          return (
            <div
              key={process ?? `hole-${start}`}
              role="listitem"
              title={text}
              className={`block ${process ? colour(process) : 'hole'} ${note === 'chosen' ? 'chosen' : ''}`}
              style={{ left: percent(start), width: percent(size) }}
            >
              <span className="sr-only">{text}</span>
              <span className="block-text" aria-hidden="true">
                <b>{process ?? 'free'}</b>
                <span>{size}</span>
                {note && <em>{note}</em>}
              </span>
              <span className="block-start" aria-hidden="true">{start}</span>
            </div>
          );
        })}
        {cursor !== undefined && (
          <span className="cursor" style={{ left: percent(cursor) }} title={`Next Fit resumes at ${cursor}`} />
        )}
      </div>
    </figure>
  );
}
