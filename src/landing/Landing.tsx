import { GuestProject } from '../workspace/GuestProject';
import { chapterIndex, tourScreens } from '../demo/chapters';
import { Link } from '../ui/link/Link';
import { Button } from '../ui/button/Button';
import { TypeEntry } from './type-entry/TypeEntry';
import { useContext, useRef, type CSSProperties } from 'react';
import { demoButtons, Navigation, useDemoAction } from '../workspace/Project';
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
      <ScrollPage onHome={() => tour.navigate(-1)}>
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
  const demo = useDemoAction();
  const frame = useRef<HTMLDivElement>(null);
  const { covered } = useContext(Navigation);
  return (
    <div className="page-end" ref={frame}>
      <div className="closing-light" aria-hidden="true">
        <SpatialLight frame={frame} interaction={frame} scene="desktop" paused={covered} />
      </div>
      <section className="closing" aria-labelledby="closing-title" data-fade-group>
        <h2 id="closing-title" data-fade>
          <TypeEntry emphasize>{heading}</TypeEntry>
        </h2>
        {demo && <Button {...demo} {...demoButtons.closing} data-fade />}
      </section>
      <footer className="site-footer" data-fade-group>
        <span className="site-signature" data-fade>
          Made by <Link kind="external" href="https://zhenlong.design/" label="Zhenlong" />
        </span>
        <nav aria-label="Project">
          <Link
            data-fade
            kind="external"
            href="https://github.com/ngzenloong/luma-site"
            label="GitHub"
          />
          <Link data-fade kind="external" href={systemHref} label="Design system" />
          <Link data-fade kind="internal" direction="up" href="#top" label="Back to top" />
        </nav>
      </footer>
    </div>
  );
}
