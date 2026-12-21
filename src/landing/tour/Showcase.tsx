import { memo, useContext, useLayoutEffect, useRef, type CSSProperties } from 'react';

import { SpatialLight } from '../../rendering/aurora/SpatialLight';
import { TourRuler } from './TourRuler';
import { Wordmark } from '../../ui/Wordmark';
import { Platforms } from '../opening/Platforms';
import { ChapterMenu } from './ChapterMenu';
import { Button } from '../../ui/button/Button';
import { Workspace } from '../../workspace/Workspace';
import { demoButtons, Navigation, useDemoAction } from '../../workspace/Project';
import { ChapterGuide, FeatureGuide } from './FeatureGuide';
import { useOpening } from '../opening/useOpening';
import { watchFades, workspaceParts } from './chapterMotion';
import { useWarmup } from './useWarmup';
import { TourSuspended } from '../../workspace/playback/useJourney';
import { useChapterScroll } from './useChapterScroll';
import { useChapterTransition } from './useChapterTransition';
import { chapters, workspaceAspect, type Chapter } from '../../demo/chapters';
import { rhythm } from '../../demo/rhythm';
import type { LandingCopy, FeatureCopy } from '../../content/schema';
import './showcase.css';
import './workspace-frame.css';
import './reading.css';
import '../opening/workspace-entry.css';

type SectionProps = {
  chapter: Chapter;
  copy: FeatureCopy;
  question: string;
  active: boolean;
  linear: boolean;
  paused: boolean;
  covered: boolean;
  deferContent: boolean;
  retained: boolean;
};

const ChapterSection = memo(function ChapterSection({
  chapter,
  copy,
  question,
  active,
  linear,
  paused,
  covered,
  deferContent,
  retained,
}: SectionProps) {
  const stage = useRef<HTMLDivElement>(null);
  const { key, link, title } = chapter;
  const warm = useWarmup(stage, active || key === 'desktop');
  useLayoutEffect(() => {
    if (!linear || !warm || retained || key === 'desktop') return;
    const host = stage.current!;
    return watchFades(host, host.querySelectorAll<HTMLElement>('.demo-window'), workspaceParts);
  }, [linear, warm, retained, key]);
  return (
    <section
      data-route={link}
      tabIndex={linear ? -1 : undefined}
      aria-label={title}
      data-layer={active ? 'active' : 'page'}
      className="deck-slide"
    >
      {linear && key !== 'desktop' && <FeatureGuide copy={copy} retained={retained} />}
      <div className="stage" ref={stage}>
        {linear && warm && <SpatialLight frame={stage} scene={key} paused={covered} />}
        <div className="stage-content">
          <div className="demo-window">
            <TourSuspended.Provider value={paused}>
              {warm && (
                <Workspace
                  deferContent={deferContent}
                  scene={key}
                  paired={key === 'desktop'}
                  question={question}
                />
              )}
            </TourSuspended.Provider>
          </div>
        </div>
      </div>
    </section>
  );
});

type Tour = ReturnType<typeof useChapterScroll>;
export function SiteHeader({ tour }: { tour: Tour }) {
  const demo = useDemoAction();
  const { index, navigate, go } = tour;
  return (
    <header className="site-header" ref={tour.header}>
      {/* WebKit can skip native links on Tab unless they opt into sequential focus. */}
      <a className="skip" href="#more" tabIndex={0} onClick={(event) => go(event, 'more')}>
        Skip the tour
      </a>
      <Wordmark
        heading={tour.layout === 'tour' && !tour.opening}
        onHome={(event) => go(event, -1)}
      />
      <nav aria-label="Product chapters">
        {chapters.map((c, i) => (
          <a
            key={c.key}
            data-fade
            href={'#' + c.link}
            aria-current={index === i ? 'step' : undefined}
            onClick={(e) => go(e, i)}
          >
            <span className="control-label">{c.title}</span>
          </a>
        ))}
      </nav>
      <ChapterMenu index={index} navigate={navigate} />
      {demo && <Button {...demo} {...demoButtons.header} data-header-action data-fade />}
    </header>
  );
}

export function Showcase({
  systemHref,
  hero,
  features,
  tour,
}: Pick<LandingCopy, 'hero' | 'features'> & { tour: Tour; systemHref: string }) {
  const { layout, pin, ruler, page, opening, preview, retainedIndex } = tour;
  const { covered } = useContext(Navigation);
  const frame = useRef<HTMLDivElement>(null);
  const phase = useOpening(pin, opening && page.from === -1, layout);
  const pending = phase === 'pending';
  const preparing = pending || phase === 'text' || phase === 'light';
  const linear = layout === 'page';
  const retainedRoute = retainedIndex === undefined ? undefined : chapters[retainedIndex].link;
  const { arrival, entering } = useChapterTransition(pin, page, layout);
  const pace = rhythm[arrival];
  const active = Math.max(0, page.index);
  const chapter = chapters[active];
  const intro = linear || opening;
  const timing = {
    '--window-aspect': workspaceAspect,
  } as CSSProperties;
  return (
    <div
      className="showcase"
      id="top"
      ref={pin}
      data-layout={layout}
      data-intro={linear || opening}
      data-first-entry={phase !== 'done' || undefined}
      data-opening={pending ? 'text' : phase}
      data-entry-pending={pending || undefined}
      data-chapter={page.index}
      data-transition={entering ? arrival : undefined}
      data-arrival={opening || linear ? undefined : arrival}
      style={timing}
    >
      <div className="copy-stack deck-grid" inert={!intro}>
        <Platforms systemHref={systemHref} hero={hero} visible={intro} phase={phase} />
      </div>
      <div className="workspace-grid">
        {layout === 'tour' && (
          <>
            <div ref={frame} className="tour-aperture" aria-hidden="true" />
            <SpatialLight
              frame={frame}
              scene={chapter.key}
              duration={pace.travel}
              paused={covered}
              tour={pin}
            />
            <ChapterGuide
              features={features}
              visit={page}
              arrival={arrival}
              entering={entering}
              onPreview={preview}
              folded={tour.guideFolded}
              retainedIndex={retainedIndex}
            />
          </>
        )}
        <div className="stage-stack">
          {(linear ? chapters : [chapter]).map((item, i) => (
            <ChapterSection
              key={i === 0 ? 'primary' : item.key}
              chapter={item}
              copy={features[item.key]}
              question={hero.question}
              linear={linear}
              active={!linear || i === active}
              deferContent={pending || phase === 'text'}
              retained={item.link === retainedRoute}
              covered={covered}
              paused={preparing || (linear ? i !== active : entering || !layout)}
            />
          ))}
        </div>
      </div>
      {layout === 'tour' && <TourRuler ruler={ruler} title={chapter.title} />}
    </div>
  );
}
