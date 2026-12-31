import { ChartBar, List, Play, SlidersHorizontal } from 'lucide-react';

const TABS = {
  setup: ['Set up', SlidersHorizontal],
  result: ['Result', Play],
  compare: ['Compare', ChartBar],
  steps: ['Steps', List]
};

export default function PhoneTabs({ tabs, active, onChange }) {
  return (
    <nav className="phone-tabs" aria-label="Sections">
      {tabs.map((tab) => {
        const [title, Icon] = TABS[tab];
        return (
          <button key={tab} aria-current={tab === active ? 'true' : undefined} onClick={() => onChange(tab)}>
            <Icon aria-hidden="true" />
            {title}
          </button>
        );
      })}
    </nav>
  );
}
