import { timeline } from '../../demo/rhythm';
import { useEffect, useRef, useState } from 'react';

// Reserve each SVG's aspect ratio before the logo loads.
const brands = [
  ['Linear', 400, 100],
  ['Figma', 1024, 640],
  ['Vercel', 261, 52],
  ['Framer', 201, 54],
  ['Cursor', 2239, 532],
] as const;

export function BrandReel({ visible }: { visible: boolean }) {
  const reel = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let timer = 0;
    let inView = false;
    function sync() {
      window.clearInterval(timer);
      if (!inView || motion.matches || document.hidden) return;
      timer = window.setInterval(() => setIndex((n) => n + 1), timeline.reelMs);
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(reel.current!);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
    };
  }, [visible]);

  const current = index % brands.length;
  return (
    <div ref={reel} className="brand-reel" role="group" aria-label="Illustrative customer logos">
      <span className="reel-caption">Trusted by</span>
      <div className="reel-window">
        {brands.map(([brand, width, height], i) => (
          <img
            key={brand}
            width={width}
            height={height}
            fetchPriority={i === 0 ? 'auto' : 'low'}
            draggable={false}
            src={'/brand/reel/' + brand.toLowerCase() + '.svg'}
            alt={brand}
            aria-hidden={i !== current}
            data-phase={
              i === current
                ? index
                  ? 'enter'
                  : 'still'
                : index && i === (index - 1) % brands.length
                  ? 'exit'
                  : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}
