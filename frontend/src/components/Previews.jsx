import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import MemoryMap from './MemoryMap.jsx';

const SEARCH = [
  { start: 0, size: 128, process: 'OS' },
  { start: 128, size: 300, process: null },
  { start: 428, size: 160, process: 'P1' },
  { start: 588, size: 220, process: null },
  { start: 808, size: 140, process: 'P3' },
  { start: 948, size: 372, process: null }
];
const PLACED = [
  ...SEARCH.slice(0, 3),
  { start: 588, size: 180, process: 'P4' },
  { start: 768, size: 40, process: null },
  ...SEARCH.slice(4)
];
const NOTES = new Map([[128, 'fits'], [588, 'chosen'], [948, 'fits']]);
const COLOURS = { OS: 'system', P1: 'colour-1', P3: 'colour-3', P4: 'colour-2' };

const REFERENCES = [
  { frames: [7, 0, 1], slot: 2, hit: false, text: 'Page 1 is loaded into the last empty frame.' },
  { frames: [2, 0, 1], slot: 0, hit: false, text: 'Page 2 replaces page 7, which was loaded first.' },
  { frames: [2, 0, 1], slot: 1, hit: true, text: 'Page 0 is already in memory, so this is a hit.' },
  { frames: [2, 3, 1], slot: 1, hit: false, text: 'Page 3 replaces page 0, now the oldest.' }
];

function useLoop(length) {
  const [index, setIndex] = useState(length - 1);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % length), 2800);
    return () => clearInterval(timer);
  }, [length]);
  return index;
}

export function AllocationPreview() {
  const placed = useLoop(2) === 1;
  return (
    <div className="preview" aria-hidden="true">
      <p>P4 needs 180 KB. {placed ? 'It goes in the smallest hole that is big enough.' : 'Best Fit checks every free hole.'}</p>
      <MemoryMap size="preview" blocks={placed ? PLACED : SEARCH} notes={placed ? undefined : NOTES} colour={(name) => COLOURS[name]} />
    </div>
  );
}

export function TranslationPreview() {
  return (
    <div className="preview address-preview" aria-hidden="true">
      <span><b>5000</b>logical</span>
      <ArrowRight />
      <span className="page"><b>1</b>page</span>
      <span className="offset"><b>904</b>offset</span>
      <ArrowRight />
      <span><b>29576</b>physical</span>
    </div>
  );
}

export function ReplacementPreview() {
  const step = REFERENCES[useLoop(REFERENCES.length)];
  return (
    <div className="preview" aria-hidden="true">
      <p>{step.text}</p>
      <ul className="frames">
        {step.frames.map((page, slot) => (
          <li key={slot} className={slot !== step.slot ? '' : step.hit ? 'hit' : 'loaded'}>
            <span>Frame {slot}</span>
            <b key={page}>{page}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
