import { Link } from '../ui/link/Link';
import { landingStory } from '../landing/LandingSpecimen';
import { useRef, useState } from 'react';
import { ViewSwitcher } from '../ui/view-switcher/ViewSwitcher';
import { SpatialLight } from '../rendering/aurora/SpatialLight';
import { TypeEntry } from '../landing/type-entry/TypeEntry';
import { chapters, workspaceAspect } from '../demo/chapters';
import { rhythm } from '../demo/rhythm';
import { profiles } from '../rendering/aurora/aurora';
import copy from '../content/landing.json';
import { OpeningLead } from '../landing/opening/Platforms';
import { GuideDescription } from '../landing/tour/FeatureGuide';
import '../landing/tour/showcase.css';
import '../landing/tour/workspace-frame.css';
import './reading-rhythm.css';

const direction = {
  desktop:
    'The conversation and terminal share one field of light. You can follow the brief into the first command.',
  plan: 'The question appears beside the plan so you can see what each choice changes.',
  cloud:
    'The preview reveals what changed. The frame stays put as the plan becomes something you can try.',
  tools: 'The shift to Amber marks the moment you can step in and change the result.',
  team: 'Orchid stays at the edges, leaving the test results easy to pick out in the center.',
};
export function ReadingRhythm() {
  const frame = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);
  const chapter = chapters[selected];
  const feature = copy.features[chapter.key];
  const timing = rhythm[chapter.key === 'desktop' ? 'build' : chapter.key];
  return (
    <main className="kit identity" id="top">
      <h1>Chapter transitions</h1>
      <p>
        I gave each chapter its own light. Switch between them and notice what stays still as the
        color changes.
      </p>
      <div className="identity-choices">
        <ViewSwitcher
          label="Chapter"
          variant="filter"
          items={chapters.map(({ title }) => title)}
          selected={chapter.title}
          onSelect={(_, index) => setSelected(index)}
        />
      </div>
      <div className="identity-study">
        <div className="identity-copy" key={chapter.key}>
          <h2>
            <TypeEntry emphasize>
              {selected === 0 ? copy.hero.first + ' ' + copy.hero.second : feature.heading}
            </TypeEntry>
          </h2>
          {selected === 0 ? (
            <OpeningLead description={copy.hero.description} enter />
          ) : (
            <GuideDescription text={feature.description} />
          )}
        </div>
        <div className="identity-aperture" ref={frame}>
          <SpatialLight frame={frame} scene={chapter.key} duration={timing.travel} />
        </div>
      </div>
      <dl className="identity-values">
        <div>
          <dt>Light</dt>
          <dd>{profiles[chapter.key].name}</dd>
        </div>
        <div>
          <dt>Window aspect</dt>
          <dd>{workspaceAspect} ∶ 1</dd>
        </div>
        <div>
          <dt>Light transition</dt>
          <dd>{timing.travel} ms</dd>
        </div>
      </dl>
      <p>{direction[chapter.key]}</p>
      <Link kind="external" href={landingStory} label="Open tour" />
    </main>
  );
}
