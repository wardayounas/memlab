const COLOURS = 8;
const COLUMN_REMS = { preview: 11, small: 15, medium: 26, large: 26 };
const SHORTEST_REMS = 1.75;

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

  const heights = blocks.map((block) => Math.max((block.size / total) * COLUMN_REMS[size], SHORTEST_REMS));
  const topOf = (i) => heights.slice(0, i).reduce((sum, height) => sum + height, 0);
  const cursorTop = () => {
    const i = blocks.findIndex(({ start, size: kb }) => cursor < start + kb);
    return i < 0 ? topOf(blocks.length) : topOf(i) + ((cursor - blocks[i].start) / blocks[i].size) * heights[i];
  };

  return (
    <figure className={`memory ${size}`}>
      {title && <figcaption>{title}</figcaption>}
      <div
        className="memory-strip"
        role="list"
        aria-label={title ?? 'Memory'}
        style={{ '--column': `${topOf(blocks.length)}rem`, '--digits': String(last.start).length }}
      >
        {blocks.map((block, i) => {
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
              style={{
                '--start': percent(start),
                '--size': percent(block.size),
                '--top': `${topOf(i)}rem`,
                '--tall': `${heights[i]}rem`,
                '--order': order.indexOf(start)
              }}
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
          <span className="cursor" style={{ '--start': percent(cursor), '--top': `${cursorTop()}rem` }} title={`Next Fit resumes at ${cursor}`} />
        )}
      </div>
    </figure>
  );
}
