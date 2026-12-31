import { useState } from 'react';
import { plural } from '../utils/labels';
import { usePhone } from '../utils/usePhone';
import Scroll from './Scroll.jsx';

const HEIGHT = 240;
const PAD = { top: 16, right: 16, bottom: 40, left: 40 };

export default function FrameSweep({ points, algorithm }) {
  const width = usePhone() ? 340 : 640;
  const [active, setActive] = useState(null);
  const most = Math.max(...points.map((point) => point.faults));
  const tick = Math.max(1, Math.ceil(most / 4));
  const top = tick * Math.ceil(most / tick);
  const ticks = Array.from({ length: top / tick + 1 }, (_, i) => i * tick);

  const x = (frames) =>
    PAD.left + ((frames - 1) / Math.max(points.length - 1, 1)) * (width - PAD.left - PAD.right - 24) + 12;
  const y = (faults) => HEIGHT - PAD.bottom - (faults / top) * (HEIGHT - PAD.top - PAD.bottom);
  const anomalies = points.filter((point) => point.anomaly);

  return (
    <figure className="sweep">
      <figcaption>
        <h3>{algorithm} faults as frames are added</h3>
        <p>
          {anomalies.length > 0
            ? anomalies
                .map(({ frames, faults }) => `Belady's anomaly: going from ${frames - 1} to ${frames} frames raises faults from ${points[frames - 2].faults} to ${faults}.`)
                .join(' ')
            : 'Every extra frame keeps faults the same or lowers them for this workload.'}
        </p>
      </figcaption>
      <svg viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={`${algorithm} page faults for 1 to ${points.length} frames. The values are in the table below.`}>
        {ticks.map((value) => (
          <g key={value}>
            <line className="grid" x1={PAD.left} x2={width - PAD.right} y1={y(value)} y2={y(value)} />
            <text x={PAD.left - 8} y={y(value) + 4} textAnchor="end">{value}</text>
          </g>
        ))}
        <polyline points={points.map(({ frames, faults }) => `${x(frames)},${y(faults)}`).join(' ')} />
        {points.map((point) => (
          <g key={point.frames} onMouseEnter={() => setActive(point)} onMouseLeave={() => setActive(null)}>
            <rect x={x(point.frames) - 22} y={PAD.top} width={44} height={HEIGHT - PAD.top - PAD.bottom} fill="transparent" />
            <circle className={point.anomaly ? 'anomaly' : ''} cx={x(point.frames)} cy={y(point.faults)} r={point.anomaly ? 7 : 5} />
            <text x={x(point.frames)} y={HEIGHT - PAD.bottom + 18} textAnchor="middle">{point.frames}</text>
          </g>
        ))}
        <text x={(width + PAD.left) / 2} y={HEIGHT - 4} textAnchor="middle">Frames</text>
        {active && (
          <text className="tip" x={x(active.frames)} y={Math.max(y(active.faults) - 14, 12)} textAnchor="middle">
            {plural(active.faults, 'fault')}
          </text>
        )}
      </svg>
      <Scroll>
        <table>
          <tbody>
            <tr><th scope="row">Frames</th>{points.map(({ frames }) => <td key={frames}>{frames}</td>)}</tr>
            <tr><th scope="row">Faults</th>{points.map(({ frames, faults, anomaly }) => <td key={frames} className={anomaly ? 'anomaly' : ''}>{faults}</td>)}</tr>
          </tbody>
        </table>
      </Scroll>
    </figure>
  );
}
