import { ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function StepPlayer({ title, count, index, onChange }) {
  const [playing, setPlaying] = useState(false);
  const [delay, setDelay] = useState(1200);
  const last = count - 1;

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => onChange(index + 1), delay);
    return () => clearTimeout(timer);
  }, [playing, index, last, delay]);

  function move(next) {
    setPlaying(false);
    onChange(next);
  }

  function togglePlay() {
    if (!playing && index >= last) onChange(0);
    setPlaying(!playing);
  }

  return (
    <div className="player">
      <h2>{title}</h2>
      <div className="player-buttons">
        <button aria-label="First step" onClick={() => move(0)} disabled={index === 0}><SkipBack /></button>
        <button aria-label="Previous step" onClick={() => move(index - 1)} disabled={index === 0}><ChevronLeft /></button>
        <button aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlay} disabled={count === 1}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button aria-label="Next step" onClick={() => move(index + 1)} disabled={index >= last}><ChevronRight /></button>
        <button aria-label="Last step" onClick={() => move(last)} disabled={index >= last}><SkipForward /></button>
      </div>
      <input
        type="range"
        aria-label="Step"
        min={1}
        max={count}
        value={index + 1}
        onChange={(event) => move(Number(event.target.value) - 1)}
      />
      <span className="player-count">Step {index + 1} of {count}</span>
      <select aria-label="Playback speed" value={delay} onChange={(event) => setDelay(Number(event.target.value))}>
        <option value={2400}>Slow</option>
        <option value={1200}>Normal</option>
        <option value={500}>Fast</option>
      </select>
    </div>
  );
}
