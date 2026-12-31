const COLOURS = 8;

export function colourOf({ initial, steps }) {
  const system = new Set(initial.blocks.map((block) => block.process));
  const names = [...new Set(steps.map((step) => step.process))].filter((name) => !system.has(name));
  return (process) => {
    const position = names.indexOf(process);
    return position >= 0 && position < COLOURS ? `colour-${position + 1}` : 'system';
  };
}

export default function MemoryMap({ title, blocks, colour, notes = new Map(), active, cursor, size = 'medium' }) {
  const last = blocks[blocks.length - 1];
  const total = last.start + last.size;
  const percent = (value) => `${(value / total) * 100}%`;
  const order = [...notes.keys()];

  return (
    <figure className={`memory ${size}`}>
      {title && <figcaption>{title}</figcaption>}
      <div className="memory-strip" role="list" aria-label={title ?? 'Memory'}>
        {blocks.map((block) => {
          const { start, process } = block;
          const note = notes.get(start);
          const text = `${process ?? 'Hole'}, ${block.size} KB, address ${start} to ${start + block.size - 1}${note ? `, ${note}` : ''}`;
          const classes = ['block', process ? colour(process) : 'hole', note?.replace(' ', '-'), start === active && 'active'];
          return (
            <div
              key={process ?? `hole-${start}`}
              role="listitem"
              title={text}
              className={classes.filter(Boolean).join(' ')}
              style={{ '--start': percent(start), '--size': percent(block.size), '--order': order.indexOf(start) }}
            >
              <span className="sr-only">{text}</span>
              <span className="block-body" aria-hidden="true">
                <b>{process ?? 'free'}</b>
                <span>{block.size}</span>
                {note && <em>{note}</em>}
              </span>
              <span className="block-start" aria-hidden="true">{start}</span>
            </div>
          );
        })}
        {cursor !== undefined && (
          <span className="cursor" style={{ '--start': percent(cursor) }} title={`Next Fit resumes at ${cursor}`} />
        )}
      </div>
    </figure>
  );
}
