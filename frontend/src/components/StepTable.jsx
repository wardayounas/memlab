import Scroll from './Scroll.jsx';

export default function StepTable({ steps, index, columns, onSelect }) {
  return (
    <Scroll>
      <table className="steps">
        <thead>
          <tr>
            <th scope="col">Step</th>
            {columns.map(({ title }) => <th scope="col" key={title}>{title}</th>)}
            <th scope="col">Why</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((step, i) => (
            <tr key={step.step} className={i === index ? 'current' : ''} aria-current={i === index ? 'step' : undefined}>
              <td><button className="small" aria-label={`Go to step ${step.step}`} onClick={() => onSelect(i)}>{step.step}</button></td>
              {columns.map(({ title, value }) => <td key={title} data-label={title}>{value(step)}</td>)}
              <td className="why">{step.explanation}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}
