import { useEffect, useState, useSyncExternalStore } from 'react';
import { ViewSwitcher } from '../../ui/view-switcher/ViewSwitcher';
import { Link } from '../../ui/link/Link';
import { Button } from '../../ui/button/Button';
import { LandingSpecimen, landingStory } from '../LandingSpecimen';
import './grid-study.css';

const viewports = [
  { name: 'Desktop', width: 1440, height: 900 },
  { name: 'Ultrawide', width: 1920, height: 900 },
  { name: 'Tablet', width: 820, height: 1080 },
  { name: 'Phone', width: 390, height: 844 },
] as const;

type Layout = {
  tour: boolean;
  firstColumn: number;
  navigation: string;
  focused: boolean;
  chapter: number;
};

function followViewport(listener: () => void) {
  window.addEventListener('resize', listener);
  return () => window.removeEventListener('resize', listener);
}

function viewportPreset() {
  return innerWidth <= 600 ? 3 : innerWidth <= 850 ? 2 : 0;
}

function useLayoutReadout(doc: Document | undefined) {
  const [layout, setLayout] = useState<Layout>();
  useEffect(() => {
    const view = doc?.defaultView;
    if (!view) return;
    const embedded = view.document;
    let frame = 0;
    const layoutObserver = new MutationObserver(schedule);
    const mountObserver = new MutationObserver(bind);
    function update() {
      frame = 0;
      const header = embedded.querySelector<HTMLElement>('.site-header');
      const scene = embedded.querySelector<HTMLElement>('.showcase');
      const nav = header?.querySelector('nav');
      if (!header || !scene?.dataset.layout || !nav || !view) return;
      const track = view.getComputedStyle(header);
      const sceneStyle = view.getComputedStyle(scene);
      const firstColumn = Number(sceneStyle.getPropertyValue('--opening-line'));
      const gap = parseFloat(track.columnGap);
      const column = parseFloat(track.gridTemplateColumns);
      const origin = header.getBoundingClientRect().left + parseFloat(track.paddingLeft);
      const x = (nav.getBoundingClientRect().left - origin) / (column + gap);
      const navigation =
        view.getComputedStyle(nav).display === 'none'
          ? 'Menu at the right edge'
          : 'Column ' + (Math.round(x * 10) / 10 + 1).toFixed(1).replace(/\.0$/, '');
      const tour = scene.dataset.layout === 'tour';
      const focused = tour && scene.dataset.intro === 'false';
      const chapter = Math.max(0, Number(scene.dataset.chapter));
      setLayout((previous) =>
        previous?.tour === tour &&
        previous.firstColumn === firstColumn &&
        previous.navigation === navigation &&
        previous.focused === focused &&
        previous.chapter === chapter
          ? previous
          : { tour, firstColumn, navigation, focused, chapter },
      );
    }
    function schedule() {
      if (!frame && view) frame = view.requestAnimationFrame(update);
    }
    function bind() {
      const header = embedded.querySelector('.site-header');
      const scene = embedded.querySelector('.showcase');
      if (!header || !scene) return;
      mountObserver.disconnect();
      layoutObserver.observe(header, { attributes: true, attributeFilter: ['style'] });
      layoutObserver.observe(scene, {
        attributes: true,
        attributeFilter: ['data-layout', 'data-intro', 'data-chapter'],
      });
      schedule();
    }
    mountObserver.observe(embedded.body, { childList: true, subtree: true });
    bind();
    view.addEventListener('resize', schedule);
    return () => {
      view.cancelAnimationFrame(frame);
      view.removeEventListener('resize', schedule);
      mountObserver.disconnect();
      layoutObserver.disconnect();
    };
  }, [doc]);
  return layout;
}

export function GridStudy() {
  const [selected, setIndex] = useState<number>();
  const [overlay, setOverlay] = useState(true);
  const [doc, setDocument] = useState<Document>();
  const suggested = useSyncExternalStore(followViewport, viewportPreset, () => 0);
  const index = selected ?? suggested;
  const viewport = viewports[index];
  const layout = useLayoutReadout(doc);

  useEffect(() => {
    doc?.documentElement.toggleAttribute('data-grid', overlay);
  }, [doc, overlay]);

  function visit(chapter: 'top' | 'plan') {
    doc?.querySelector<HTMLAnchorElement>('.site-header a[href="#' + chapter + '"]')?.click();
  }

  return (
    <section className="grid-study" aria-label="Responsive grid explorer">
      <div className="grid-study-controls">
        <ViewSwitcher
          label="Example viewport"
          items={viewports.map(({ name }) => name)}
          variant="filter"
          selected={viewport.name}
          onSelect={(_, index) => setIndex(index)}
        />
        <Button
          label="Show guides"
          size="sm"
          variant={overlay ? 'secondary' : 'ghost'}
          aria-pressed={overlay}
          onPress={() => setOverlay((value) => !value)}
        />
      </div>
      <div className="grid-study-controls">
        <ViewSwitcher
          label="Page position"
          variant="filter"
          items={['Opening', 'Plan']}
          isDisabled={!layout}
          selected={layout?.chapter === 0 ? 'Opening' : layout?.chapter === 1 ? 'Plan' : undefined}
          onSelect={(name) => visit(name === 'Opening' ? 'top' : 'plan')}
        />
        <span className="kit-meta">
          {viewport.width} × {viewport.height} CSS px
        </span>
      </div>
      <LandingSpecimen width={viewport.width} height={viewport.height} onDocument={setDocument} />
      <dl className="grid-study-readout">
        <div>
          <dt>Grid</dt>
          <dd>
            <span className="guide-key-column" />9 columns <span className="guide-key-row" />6
            viewport rows
          </dd>
        </div>
        <div>
          <dt>Composition</dt>
          <dd>
            {layout
              ? layout.tour
                ? layout.focused
                  ? 'Guide + workspace'
                  : 'Columns ' + layout.firstColumn + '–' + (10 - layout.firstColumn)
                : 'Reading page'
              : 'Loading live page'}
          </dd>
        </div>
        <div>
          <dt>Header navigation</dt>
          <dd>{layout?.navigation ?? '—'}</dd>
        </div>
      </dl>
      <p className="grid-caption">
        {layout?.tour
          ? layout.firstColumn === 3
            ? 'On wide screens, two outer columns on each side keep the headline and workspace together. Navigation stays on column three.'
            : 'Follow Plan. The navigation moves from column two to three as the guide takes the first two columns.'
          : 'The five chapters stack vertically. Each introduction stays with its workspace.'}
      </p>
      <Link kind="external" href={landingStory + '&grid=1'} label="Open full-size grid" />
    </section>
  );
}
