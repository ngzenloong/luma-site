import { Link } from '../ui/link/Link';
import { storyLink } from '../../.storybook/links';
import { landingStory } from '../landing/LandingSpecimen';
import { useRef, useState } from 'react';
import { ViewSwitcher } from '../ui/view-switcher/ViewSwitcher';
import { SpatialLight } from '../rendering/aurora/SpatialLight';
import { TypeEntry } from '../landing/type-entry/TypeEntry';
import { chapters, workspaceAspect } from '../demo/chapters';
import { arrivalFor, rhythm, type Arrival } from '../demo/rhythm';
import { profiles } from '../rendering/aurora/aurora';
import copy from '../content/landing.json';
import { OpeningLead } from '../landing/opening/Platforms';
import { GuideDescription } from '../landing/tour/FeatureGuide';
import '../landing/tour/showcase.css';
import '../landing/tour/workspace-frame.css';
import './reading-rhythm.css';

const direction = {
  desktop:
    'The two windows overlap in the opening. I wanted the terminal to feel like part of the same task.',
  plan: 'The first scroll makes room for a caption beside the workspace. This is where the frame comes to rest.',
  cloud:
    'Plan folds down to a title. Build opens directly beneath it, leaving the workspace where your eye already is.',
  tools:
    'Keep your eyes on the center. You can pick up the shift to Amber at the edge of your vision.',
  team: 'The last caption folds at the end of the scroll. The titles stay together as the gallery leaves the screen.',
};
export function ReadingRhythm() {
  const frame = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);
  const [arrival, setArrival] = useState<Arrival>();
  const visited = useRef(new Set([0]));
  function visit(index: number) {
    if (index === selected) return;
    setArrival(arrivalFor({ index, from: selected }, visited.current));
    visited.current.add(index);
    setSelected(index);
  }
  const chapter = chapters[selected];
  const feature = copy.features[chapter.key];
  const travel = arrival ? rhythm[arrival].travel : 0;
  return (
    <main className="kit identity" id="top">
      <h1>Reading rhythm</h1>
      <p>
        I hid the workspace so you can watch the edges of the light. Choose Build, then Refine, then
        Build again. The return trip is shorter.
      </p>
      <div className="identity-choices">
        <ViewSwitcher
          label="Chapter"
          variant="filter"
          items={chapters.map(({ title }) => title)}
          selected={chapter.title}
          onSelect={(_, index) => visit(index)}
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
          <SpatialLight frame={frame} scene={chapter.key} duration={travel} />
        </div>
      </div>
      <dl className="identity-values">
        <div>
          <dt>Light</dt>
          <dd>{profiles[chapter.key].name}</dd>
        </div>
        <div>
          <dt>{selected ? 'Target window ratio' : 'Opening layout'}</dt>
          <dd>{selected ? workspaceAspect + ' ∶ 1' : 'App + CLI'}</dd>
        </div>
        <div>
          <dt>Camera travel</dt>
          <dd>{travel ? travel + ' ms' : 'Initial view'}</dd>
        </div>
      </dl>
      <p>{direction[chapter.key]}</p>
      <div className="kit-line">
        <Link kind="external" href={landingStory + '#' + chapter.link} label="Open this chapter" />
        <Link {...storyLink('foundations-brand--experience-design')} label="See the layout" />
      </div>
    </main>
  );
}
