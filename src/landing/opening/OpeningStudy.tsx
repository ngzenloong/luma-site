import { useEffect, useState } from 'react';
import { Button } from '../../ui/button/Button';
import { LandingSpecimen, visitSection } from '../LandingSpecimen';
const openingPhases = ['text', 'light', 'workspace'];

export function OpeningStudy() {
  const [revision, setRevision] = useState(0);
  const [doc, setDocument] = useState<Document>();
  const [phase, setPhase] = useState('text');
  useEffect(() => {
    if (!doc) return;
    function read() {
      const next = doc?.querySelector<HTMLElement>('.showcase[data-layout]')?.dataset.opening;
      if (next) setPhase(next);
    }
    const observer = new MutationObserver(read);
    const showcase = doc.querySelector('.showcase');
    if (!showcase) return;
    observer.observe(showcase, { attributes: true, attributeFilter: ['data-opening'] });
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
              if (doc) visitSection(doc, 'plan');
            }}
          />
          <Button
            label="Skip to tools"
            size="sm"
            variant="ghost"
            isDisabled={!doc}
            onPress={() => {
              if (doc) visitSection(doc, 'more');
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
      <LandingSpecimen revision={revision} onDocument={setDocument} />
    </section>
  );
}
