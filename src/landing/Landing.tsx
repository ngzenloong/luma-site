import { author, linkedInProfile } from '../app/site';
import { GuestProject } from '../workspace/GuestProject';
import { CopyEmphasis } from './CopyEmphasis';
import { chapters, chapterIndex, tourScreens } from '../demo/chapters';
import { Link } from '../ui/link/Link';
import { TeamCall } from '../workspace/TeamCall';
import { useWarmup } from './tour/useWarmup';
import { Invitation } from './Invitation';
import { useRef, type CSSProperties } from 'react';
import { ToolShelf } from './ToolShelf';
import { useChapterScroll } from './tour/useChapterScroll';
import { SiteHeader, Showcase } from './tour/Showcase';
import { ScrollPage } from './ScrollPage';
import type { LandingCopy } from '../content/schema';

export function Landing({
  copy,
  systemHref = (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:6006/' : '/storybook/') +
    '?path=/story/overview--overview',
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
            <Showcase
              systemHref={systemHref}
              tour={tour}
              hero={copy.hero}
              features={copy.features}
            />
            {!tour.layout && (
              <div className="initial-chapters">
                {chapters.map(({ key, link, title }) => (
                  <section id={link} key={key} aria-label={title}>
                    <h2>
                      <CopyEmphasis>{copy.features[key].heading}</CopyEmphasis>
                    </h2>
                    <p>{copy.features[key].description}</p>
                  </section>
                ))}
              </div>
            )}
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
  return (
    <div className="page-end" ref={frame}>
      <Invitation frame={frame} heading={heading} systemHref={systemHref} />
      <footer className="site-footer">
        <div className="closing-call" ref={meeting} data-fade-group>
          <div data-fade>{warm && <TeamCall />}</div>
        </div>
        <div className="footer-credits" data-fade-group>
          <span data-fade>
            Made by <Link kind="external" {...author} />
          </span>
          <Link
            data-fade
            kind="external"
            {...linkedInProfile}
            variant="icon"
            icon="linkedin"
            align="end"
          />
        </div>
      </footer>
    </div>
  );
}
