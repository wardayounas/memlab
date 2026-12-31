import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const EDGES = {
  left: [ChevronLeft, -1, 0],
  right: [ChevronRight, 1, 0],
  up: [ChevronUp, 0, -1],
  down: [ChevronDown, 0, 1]
};

export default function Scroll({ ref, className = '', children }) {
  const own = useRef(null);
  const box = ref ?? own;
  const [more, setMore] = useState('');

  function check() {
    if (!box.current) return;
    const { scrollLeft, scrollTop, scrollWidth, scrollHeight, clientWidth, clientHeight } = box.current;
    const hidden = {
      left: scrollLeft,
      right: scrollWidth - clientWidth - scrollLeft,
      up: scrollTop,
      down: scrollHeight - clientHeight - scrollTop
    };
    setMore(Object.keys(EDGES).filter((edge) => hidden[edge] > 6).join(' '));
  }

  useEffect(check);

  useEffect(() => {
    const sizes = new ResizeObserver(check);
    sizes.observe(box.current);
    return () => sizes.disconnect();
  }, []);

  return (
    <div className={`scroll ${className}`}>
      <div className="scroll-box" ref={box} onScroll={check}>{children}</div>
      {more && more.split(' ').map((edge) => {
        const [Icon, x, y] = EDGES[edge];
        const { clientWidth, clientHeight } = box.current;
        return (
          <span key={edge} className={`edge ${edge}`} aria-hidden="true">
            <button
              type="button"
              tabIndex={-1}
              onClick={() => box.current.scrollBy({ left: x * clientWidth * 0.7, top: y * clientHeight * 0.7, behavior: 'smooth' })}
            >
              <Icon />
            </button>
          </span>
        );
      })}
    </div>
  );
}
