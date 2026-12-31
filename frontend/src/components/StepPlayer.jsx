import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function StepPlayer({ count, index, playing, onPlaying, onChange }) {
  const [delay, setDelay] = useState(1600);
  const last = count - 1;

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      onPlaying(false);
      return;
    }
    const timer = setTimeout(() => onChange(index + 1), delay);
    return () => clearTimeout(timer);
  }, [playing, index, last, delay]);

  function move(next) {
    onPlaying(false);
    onChange(next);
  }

  function togglePlay() {
    if (!playing && index >= last) onChange(0);
    onPlaying(!playing);
  }

  return (
    <div className="player">
      <div className="player-buttons">
        <button className="icon" aria-label="Previous step" onClick={() => move(index - 1)} disabled={index === 0}>
          <ChevronLeft />
        </button>
        <button className="primary icon play" aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlay} disabled={count === 1}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button className="icon" aria-label="Next step" onClick={() => move(index + 1)} disabled={index >= last}>
          <ChevronRight />
        </button>
      </div>
      <input
        type="range"
        aria-label="Step"
        min={1}
        max={count}
        value={index + 1}
        style={{ '--progress': `${last ? (index / last) * 100 : 100}%` }}
        onChange={(event) => move(Number(event.target.value) - 1)}
      />
      <span className="player-count">Step {index + 1} of {count}</span>
      <select aria-label="Playback speed" value={delay} onChange={(event) => setDelay(Number(event.target.value))}>
        <option value={2800}>Slow</option>
        <option value={1600}>Normal</option>
        <option value={700}>Fast</option>
      </select>
    </div>
  );
}
