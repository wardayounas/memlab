import Scroll from './Scroll.jsx';

const ORDER = {
  fifo: ['Queue, oldest page first', (frame) => frame.loadedAt],
  lru: ['Least recently used page first', (frame) => frame.lastUsed],
  optimal: ['Page needed furthest in the future first', (frame) => (frame.nextUse ? -frame.nextUse : -Infinity)]
};
const RADIUS = 78;
const PER_ROW = 5;

function ClockDial({ steps, index }) {
  const { frames, hand, slot } = steps[index];
  const angle = 360 / frames.length;
  const laps = steps.slice(1, index + 1).filter((step, i) => step.hand < steps[i].hand).length;

  return (
    <svg className="dial" viewBox="-110 -110 220 220" role="img" aria-label={`The clock hand points at frame ${hand}.`}>
      <circle className="dial-face" r={RADIUS} />
      <g className="dial-hand" style={{ transform: `rotate(${laps * 360 + hand * angle}deg)` }}>
        <line y2={-RADIUS + 34} />
        <path d={`M-7 ${-RADIUS + 36} L7 ${-RADIUS + 36} L0 ${-RADIUS + 24} Z`} />
      </g>
      {frames.map((frame, i) => {
        const turn = ((i * angle - 90) * Math.PI) / 180;
        return (
          <g key={i} transform={`translate(${RADIUS * Math.cos(turn)} ${RADIUS * Math.sin(turn)})`}>
            <circle className={`dial-frame ${frame?.referenceBit ? 'used' : ''} ${slot === i ? 'current' : ''}`} r="21" />
            <text className={frame?.referenceBit ? 'used' : ''} y="6">{frame?.page ?? '-'}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function EvictionOrder({ algorithm, steps, index }) {
  const { frames } = steps[index];

  if (algorithm === 'clock') {
    if (frames.length > 10) return null;
    return (
      <div className="eviction clock">
        <ClockDial steps={steps} index={index} />
        <div>
          <h3>Clock hand</h3>
          <p>A filled page has reference bit 1 and gets a second chance. The hand clears the bit and moves on. A page with bit 0 is replaced.</p>
        </div>
      </div>
    );
  }

  const [title, rank] = ORDER[algorithm];
  const inMemory = frames.filter(Boolean);
  const queue = [...inMemory].sort((a, b) => (rank(a) < rank(b) ? -1 : rank(a) > rank(b) ? 1 : 0));

  return (
    <div className="eviction">
      <h3>{title}</h3>
      <Scroll>
        <ol className="queue" style={{ '--count': frames.length, '--rows': Math.ceil(frames.length / PER_ROW) }}>
          {inMemory.map((frame) => {
            const place = queue.indexOf(frame);
            const next = place === 0 && inMemory.length === frames.length;
            return (
              <li
                key={frame.page}
                className={next ? 'next' : ''}
                style={{ '--place': place, '--column': place % PER_ROW, '--row': Math.floor(place / PER_ROW) }}
              >
                <b>{frame.page}</b>
                {next && <span>next out</span>}
              </li>
            );
          })}
        </ol>
      </Scroll>
    </div>
  );
}
