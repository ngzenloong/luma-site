import { useEffect, useState } from 'react';
import { Button } from '../../ui/button/Button';
import { LandingSpecimen } from '../LandingSpecimen';
const openingPhases = ['text', 'light', 'workspace'];

export function OpeningStudy() {
  const [revision, setRevision] = useState(0);
  const [doc, setDocument] = useState<Document>();
  const [phase, setPhase] = useState('text');
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const viewport = matchMedia('(max-width: 720px)');
    const update = () => setCompact(viewport.matches);
    update();
    viewport.addEventListener('change', update);
    return () => viewport.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (!doc) return;
    function read() {
      const next = doc?.querySelector<HTMLElement>('.showcase[data-layout]')?.dataset.opening;
      if (next) setPhase(next);
    }
    const observer = new MutationObserver(read);
    observer.observe(doc.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-opening', 'data-layout'],
    });
    read();
    return () => observer.disconnect();
  }, [doc]);

  return (
    <section className="opening-study" aria-label="Live entrance sequence">
      <div className="opening-study-controls">
        <div className="kit-line">
          <Button
            label="Replay opening"
            size="sm"
            variant="secondary"
            onPress={() => {
              setPhase('text');
              setDocument(undefined);
              setRevision((value) => value + 1);
            }}
          />
          <Button
            label="Continue to Plan"
            size="sm"
            variant="ghost"
            isDisabled={!doc}
            onPress={() => {
              doc?.querySelector<HTMLAnchorElement>('.site-header a[href="#plan"]')?.click();
            }}
          />
        </div>
        <ol className="opening-phases" aria-label="Entrance order">
          {openingPhases.map((name) => (
            <li key={name} aria-current={name === phase ? 'step' : undefined}>
              {name}
            </li>
          ))}
        </ol>
      </div>
      <LandingSpecimen
        width={compact ? 390 : 1440}
        height={compact ? 844 : 900}
        revision={revision}
        onDocument={setDocument}
      />
    </section>
  );
}
