import { repositoryUrl, linkedInUrl } from '../app/site';
import { GuestProject } from '../workspace/GuestProject';
import { chapterIndex, tourScreens } from '../demo/chapters';
import { Link } from '../ui/link/Link';
import { TeamCall } from '../workspace/TeamCall';
import { useWarmup } from './tour/useWarmup';
import { TypeEntry } from './type-entry/TypeEntry';
import { useContext, useRef, type CSSProperties } from 'react';
import { Navigation } from '../workspace/Project';
import { SpatialLight } from '../rendering/aurora/SpatialLight';
import { ToolShelf } from './ToolShelf';
import { useChapterScroll } from './tour/useChapterScroll';
import { SiteHeader, Showcase } from './tour/Showcase';
import { ScrollPage } from './ScrollPage';
import './landing.css';

import type { LandingCopy } from '../content/schema';

export function Landing({
  copy,
  systemHref = process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:6006/' : '/storybook/',
}: {
  copy: LandingCopy;
  systemHref?: string;
}) {
  const tour = useChapterScroll();
  return (
    <GuestProject copy={copy} visit={(key) => tour.navigate(chapterIndex(key))}>
      <SiteHeader tour={tour} />
      <ScrollPage>
        <main className="landing-grid">
          <div className="tour-track" style={{ '--tour-screens': tourScreens } as CSSProperties}>
            <Showcase tour={tour} hero={copy.hero} features={copy.features} />
          </div>
          <ToolShelf tools={copy.tools} enabled={Boolean(tour.layout)} />
        </main>
        <Closing heading={copy.access.heading} systemHref={systemHref} />
      </ScrollPage>
    </GuestProject>
  );
}

function Closing({ heading, systemHref }: { heading: string; systemHref: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const meeting = useRef<HTMLDivElement>(null);
  const warm = useWarmup(meeting);
  const { covered } = useContext(Navigation);
  return (
    <div className="page-end" ref={frame}>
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
      <footer className="site-footer">
        <div className="closing-call" ref={meeting} data-fade-group>
          <div data-fade>{warm && <TeamCall />}</div>
        </div>
        <div className="footer-credits" data-fade-group>
          <span data-fade>
            Made by <Link kind="external" href="https://zhenlong.design/" label="Zhenlong" />
          </span>
          <Link
            data-fade
            kind="external"
            href={linkedInUrl}
            label="Zhenlong on LinkedIn"
            icon="linkedin"
            align="end"
          />
        </div>
      </footer>
    </div>
  );
}
