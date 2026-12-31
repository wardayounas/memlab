import { Check, Minus, X } from 'lucide-react';

const TONES = { good: Check, bad: X, neutral: Minus };

export default function Badge({ tone, children }) {
  const Icon = TONES[tone];
  return <span className={`badge ${tone}`}><Icon aria-hidden="true" />{children}</span>;
}
