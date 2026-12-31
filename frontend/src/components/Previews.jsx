import { ArrowRight } from 'lucide-react';

export function AllocationPreview() {
  return (
    <div className="preview" aria-hidden="true">
      <span className="tile system" style={{ flex: 2 }}>OS</span>
      <span className="tile colour-1" style={{ flex: 3 }}>P1</span>
      <span className="tile colour-2 arriving" style={{ flex: 4 }}>P4</span>
      <span className="gap" style={{ flex: 1.5 }} />
      <span className="tile colour-3" style={{ flex: 3 }}>P3</span>
      <span className="gap" style={{ flex: 4 }} />
    </div>
  );
}

export function TranslationPreview() {
  return (
    <div className="preview address-preview" aria-hidden="true">
      <b>5000</b>
      <ArrowRight />
      <span className="tile colour-8">1</span>
      <span className="tile colour-3">904</span>
      <ArrowRight />
      <b>29576</b>
    </div>
  );
}

export function ReplacementPreview() {
  return (
    <div className="preview frame-preview" aria-hidden="true">
      <span className="tile colour-1"><span className="old">7</span><span className="new">2</span></span>
      <span className="tile colour-2"><span className="old">0</span><span className="new">3</span></span>
      <span className="tile colour-6">1</span>
    </div>
  );
}
