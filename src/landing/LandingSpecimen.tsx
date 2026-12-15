import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Chapter } from '../demo/chapters';
import './landing-specimen.css';

export const landingStory = './iframe.html?id=site--tour&viewMode=story';

export function visitSection(
  doc: Document,
  target: Chapter['link'] | 'top' | 'more' | 'team-call',
) {
  if (target === 'team-call') {
    if (doc.location.hash === '#' + target)
      doc.defaultView?.scrollTo({ top: doc.documentElement.scrollHeight, behavior: 'instant' });
    else doc.location.hash = target;
    return;
  }
  doc.querySelector<HTMLAnchorElement>('.site-header a[href="#' + target + '"]')?.click();
}

type Props = {
  width?: number;
  height?: number;
  start?: Chapter['link'];
  revision?: number;
  onDocument?: (document: Document) => void;
};

export function LandingSpecimen({ width, height, start, revision, onDocument }: Props) {
  const slot = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState<Document>();
  // Storybook mounts the story after the iframe load event.
  useEffect(() => {
    if (!page || !onDocument) return;
    const ready = () => {
      if (!page.querySelector('.showcase[data-layout]')) return;
      observer.disconnect();
      onDocument(page);
    };
    const observer = new MutationObserver(ready);
    observer.observe(page.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-layout'],
    });
    ready();
    return () => observer.disconnect();
  }, [page, onDocument]);
  const [size, setSize] = useState({ width: 0, height: 0, scale: 0 });

  useLayoutEffect(() => {
    const element = slot.current!;
    const style = getComputedStyle(element);
    const maxHeight = parseFloat(style.getPropertyValue('--specimen-panel'));
    function fit(inlineSize: number) {
      const compact = inlineSize <= 720;
      const w = width ?? (compact ? 390 : 1440);
      const h = height ?? (compact ? 844 : 900);
      setSize({ width: w, height: h, scale: Math.min(1, inlineSize / w, maxHeight / h) });
    }
    fit(element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    const resize = new ResizeObserver(([entry]) => fit(entry.contentRect.width));
    resize.observe(element);
    return () => resize.disconnect();
  }, [width, height]);

  return (
    <div className="landing-specimen" ref={slot}>
      {size.scale > 0 && (
        <div
          className="landing-specimen-viewport"
          style={{ width: size.width * size.scale, height: size.height * size.scale }}
        >
          <iframe
            key={revision}
            src={landingStory + '&globals=a11y.manual:!true' + (start ? '#' + start : '')}
            title="Luma landing page"
            width={size.width}
            height={size.height}
            style={{ transform: 'scale(' + size.scale + ')' }}
            onLoad={(event) => {
              const doc = event.currentTarget.contentDocument;
              if (doc) setPage(doc);
            }}
          />
        </div>
      )}
    </div>
  );
}
