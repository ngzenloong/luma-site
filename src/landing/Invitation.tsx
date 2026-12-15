import { useContext, type RefObject } from 'react';
import { repositoryUrl } from '../app/site';
import { Link } from '../ui/link/Link';
import { Navigation } from '../workspace/Project';
import { SpatialLight } from '../rendering/aurora/SpatialLight';
import { TypeEntry } from './type-entry/TypeEntry';
import './landing.css';

export function Invitation({
  frame,
  heading,
  systemHref,
}: {
  frame: RefObject<HTMLDivElement | null>;
  heading: string;
  systemHref: string;
}) {
  const { covered } = useContext(Navigation);
  return (
    <>
      <div className="closing-light" aria-hidden="true">
        <SpatialLight frame={frame} interaction={frame} scene="desktop" paused={covered} />
      </div>
      <section className="closing" aria-labelledby="closing-title" data-fade-group>
        <h2 id="closing-title" className="opening-headline" data-fade>
          <TypeEntry emphasize>{heading}</TypeEntry>
        </h2>
        <nav aria-label="Project">
          <Link
            data-fade
            kind="external"
            variant="primary"
            size="lg"
            href={systemHref}
            label="Design system"
          />
          <Link
            data-fade
            kind="external"
            variant="secondary"
            size="lg"
            href={repositoryUrl}
            label="GitHub"
          />
        </nav>
      </section>
    </>
  );
}
