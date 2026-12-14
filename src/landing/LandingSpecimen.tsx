import { useLayoutEffect, useRef, useState } from 'react';
import './landing-specimen.css';

export const landingStory = './iframe.html?id=site--tour&viewMode=story';

type Props = {
  width: number;
  height: number;
  revision?: number;
  onDocument: (document: Document) => void;
};

export function LandingSpecimen({ width, height, revision, onDocument }: Props) {
  const slot = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const element = slot.current!;
    const style = getComputedStyle(element);
    const maxHeight = parseFloat(style.getPropertyValue('--specimen-panel'));
    function fit(inlineSize: number) {
      setScale(Math.min(1, inlineSize / width, maxHeight / height));
    }
    fit(element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    const resize = new ResizeObserver(([entry]) => fit(entry.contentRect.width));
    resize.observe(element);
    return () => resize.disconnect();
  }, [width, height]);

  return (
    <div className="landing-specimen" ref={slot}>
      {scale > 0 && (
        <div
          className="landing-specimen-viewport"
          style={{ width: width * scale, height: height * scale }}
        >
          <iframe
            key={revision}
            src={landingStory + '&globals=a11y.manual:!true'}
            title="Luma landing page"
            width={width}
            height={height}
            style={{ transform: 'scale(' + scale + ')' }}
            onLoad={(event) => {
              const doc = event.currentTarget.contentDocument;
              if (doc) onDocument(doc);
            }}
          />
        </div>
      )}
    </div>
  );
}
