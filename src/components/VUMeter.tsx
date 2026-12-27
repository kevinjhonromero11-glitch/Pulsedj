import React, { useEffect, useState } from 'react';
import { audioEngine } from '../audio/audioEngine';

const SEGMENTS = 14;

export const VUMeter: React.FC = () => {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    let rafId = 0;
    let smoothed = 0;
    const tick = () => {
      const peak = audioEngine.getPeakLevel('master');
      smoothed = peak > smoothed ? peak : smoothed * 0.86;
      setLevel(smoothed);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const litCount = Math.round(level * SEGMENTS);

  return (
    <div className="flex items-center gap-[2px] h-3.5" aria-label="Master peak output level">
      {Array.from({ length: SEGMENTS }).map((_, i) => {
        const active = i < litCount;
        let activeColor = 'bg-orange-500';
        if (i >= SEGMENTS - 2) activeColor = 'bg-red-500';
        else if (i >= SEGMENTS - 5) activeColor = 'bg-amber-400';

        return (
          <span
            key={i}
            className={`h-full w-1.5 rounded-[1px] transition-colors duration-75 ${
              active ? activeColor : 'bg-zinc-800'
            }`}
          />
        );
      })}
    </div>
  );
};
