import { useIsFetching } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

const TopProgressBar: React.FC = () => {
  const isFetching = useIsFetching();
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  const prevFetching = useRef(0);

  useEffect(() => {
    // State changes happen in the next frame / after a delay, never synchronously in the effect (CQ-002).
    const wasFetching = prevFetching.current > 0;
    prevFetching.current = isFetching;
    if (isFetching > 0) {
      const frame = requestAnimationFrame(() => { setVisible(true); setWidth(80); });
      return () => cancelAnimationFrame(frame);
    }
    if (wasFetching) {
      const frame = requestAnimationFrame(() => setWidth(100));
      const timer = setTimeout(() => {
        setVisible(false);
        setWidth(0);
      }, 300);
      return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
    }
  }, [isFetching]);

  if (!visible && width === 0) return null;

  return (
    <div
      className="fixed top-0 left-0 h-[3px] z-[9999] transition-all duration-300 ease-out"
      style={{
        width: `${width}%`,
        background: 'linear-gradient(90deg, #a21caf, #c026d3, #e879f9)',
        opacity: visible ? 1 : 0,
        transition: 'width 0.3s ease-out, opacity 0.2s ease-out',
      }}
    />
  );
};

export default TopProgressBar;
