import Badge from '../components/Badge.jsx';
import PagingTabs from '../components/PagingTabs.jsx';
import Stats from '../components/Stats.jsx';
import Workspace from '../components/Workspace.jsx';

const PAGE_SIZES = Array.from({ length: 13 }, (_, i) => 2 ** (i + 4));

const tlbBadge = (step) => <Badge tone={step.tlb === 'hit' ? 'good' : 'neutral'}>{step.tlb}</Badge>;

const columns = [
  { title: 'Address', value: (step) => step.address },
  { title: 'Page', value: (step) => step.page },
  { title: 'Offset', value: (step) => step.offset },
  { title: 'TLB', value: tlbBadge },
  { title: 'Physical', value: (step) => step.physicalAddress ?? <Badge tone="bad">invalid</Badge> }
];

function Form({ draft, onChange }) {
  const field = (name) => ({ value: draft[name], onChange: (event) => onChange({ [name]: event.target.value }) });

  return (
    <>
      <label>
        Page size in bytes
        <select {...field('pageSize')}>
          {PAGE_SIZES.map((size) => <option key={size}>{size}</option>)}
        </select>
      </label>
      <label>
        TLB entries
        <input inputMode="numeric" {...field('tlbSize')} />
      </label>
      <label>
        Page table
        <textarea rows={2} {...field('pageTable')} />
        <small>The frame of page 0, then page 1, and so on. Use - for an invalid page.</small>
      </label>
      <label>
        Logical addresses
        <textarea rows={3} {...field('addresses')} />
      </label>
    </>
  );
}

function SplitAddress({ title, value, parts }) {
  return (
    <div className="address">
      <h3>{title}</h3>
      <p className="address-value">{value}</p>
      <div className="address-parts">
        {parts.map(([label, number]) => (
          <span key={label} className={label}>
            <b>{number}</b>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function View({ trace, workload, index }) {
  const { pageTable } = workload;
  const step = trace.steps[index];
  const { page, offset, frame, address, physicalAddress, tlb, tlbEntries } = step;
  const { tlbHits, tlbMisses, invalid } = trace.summary;
  const usedTable = tlb === 'miss';

  return (
    <>
      <div className="translation">
        <SplitAddress title="Logical address" value={address} parts={[['page', page], ['offset', offset]]} />

        <div className="lookups">
          <table>
            <caption>TLB after this step {tlbBadge(step)}</caption>
            <thead><tr><th scope="col">Page</th><th scope="col">Frame</th><th scope="col">Last used</th></tr></thead>
            <tbody>
              {tlbEntries.map((entry) => (
                <tr key={entry.page} className={entry.page === page ? 'current' : ''}>
                  <td>{entry.page}</td><td>{entry.frame}</td><td>step {entry.lastUsed}</td>
                </tr>
              ))}
              {tlbEntries.length === 0 && <tr><td colSpan={3}>Empty</td></tr>}
            </tbody>
          </table>

          <div className="page-table">
            <table>
              <caption>Page table <span>{usedTable ? 'read' : 'not needed'}</span></caption>
              <thead><tr><th scope="col">Page</th><th scope="col">Frame</th></tr></thead>
              <tbody>
                {pageTable.map((entry, i) => (
                  <tr key={i} className={usedTable && i === page ? 'current' : ''}>
                    <td>{i}</td><td>{entry ?? 'invalid'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {frame === null ? (
          <div className="address">
            <h3>Physical address</h3>
            <p className="address-value">none</p>
            <Badge tone="bad">invalid page</Badge>
          </div>
        ) : (
          <SplitAddress title="Physical address" value={physicalAddress} parts={[['frame', frame], ['offset', offset]]} />
        )}
      </div>
      <Stats
        items={[
          ['TLB hits, whole run', tlbHits],
          ['TLB misses, whole run', tlbMisses],
          ['TLB hit ratio', `${Math.round((tlbHits / (tlbHits + tlbMisses)) * 100)}%`],
          ['Invalid addresses', invalid]
        ]}
      />
    </>
  );
}

export default function TranslationPage() {
  return (
    <>
      <PagingTabs />
      <Workspace module="paging" Form={Form} View={View} columns={columns} />
    </>
  );
}
