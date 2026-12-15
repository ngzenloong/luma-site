import { sources, storyLink, skillArchive } from '../../.storybook/links';
import { Bot } from '../rendering/light-forms/Bot';
import { forms } from '../rendering/light-forms/light-forms';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import spatial from '../../.storybook/resources/spatial-composition/SKILL.md?raw';
import light from '../../.storybook/resources/luma-light-forms/SKILL.md?raw';
import { ViewSwitcher } from '../ui/view-switcher/ViewSwitcher';
import { Link } from '../ui/link/Link';
import { Button } from '../ui/button/Button';
import { defaults } from '../demo/plan';
import { LightSurface } from '../rendering/light-forms/LightSurface';
import { LightPrint } from '../rendering/light-forms/LightPrint';
import { Artwork } from './Photograph';
import './studies.css';

const meta = {
  id: 'skills',
  title: 'Agent workflow/Skills',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
function Package({ name, source }: { name: Parameters<typeof skillArchive>[0]; source: string }) {
  const [open, setOpen] = useState(false);
  return (
    <footer className="folio-package">
      <Link kind="download" href={skillArchive(name)} label={'Download ' + name + '.zip'} />
      <Button
        variant="secondary"
        size="sm"
        aria-expanded={open}
        aria-controls={name}
        onPress={() => setOpen(!open)}
        label={open ? 'Hide SKILL.md' : 'Read SKILL.md'}
      />
      <pre id={name} lang="en" hidden={!open}>
        {source}
      </pre>
    </footer>
  );
}

const spatialStudies = [
  {
    name: 'Tadao Ando',
    work: 'Church of the Light',
    source: sources.church,
    look: 'Follow the two narrow cuts in the concrete. How much of the wall does it take to hold your eye?',
    tryIt:
      'Look at the gap between the chapter guide and the workspace in luma. It’s much wider than the gap between a title and its caption. That difference tells you which words belong together.',
  },
  {
    name: 'James Turrell',
    work: 'Dividing the Light',
    source: sources.skyspace,
    look: 'Compare the two views of the sky. How does the color of the canopy affect the color you see in the opening?',
    tryIt:
      'Watch the edge of the workspace as Build gives way to Refine. The light changes from Glacier to Amber while the window holds its position.',
  },
];

const lightStudies = [
  {
    name: 'Thomas Wilfred',
    work: 'Lumia Suite, Opus 158',
    source: sources.wilfred,
    look: 'In the film, pick one patch of light and follow it until you think you know where it’s going. What made you expect that turn?',
    tryIt:
      'Move over Halo above, then pull away. The light follows you quickly. I gave it a little more time to settle back.',
  },
  {
    name: 'Vera Molnár',
    work: 'Interruptions',
    source: sources.interruptions,
    look: 'Follow a row of short lines until it breaks. After a moment, the missing lines start to draw a shape of their own.',
    tryIt:
      'In Prism, I leave a gap in each stripe near the middle. Together those gaps cut a hexagon out of the light. At icon size, that opening is the detail I check first.',
  },
];

type Influence = {
  name: string;
  work: string;
  source: string;
  look: string;
  tryIt: string;
};

function DesignInfluences({ studies }: { studies: readonly Influence[] }) {
  const [index, select] = useState(0);
  const study = studies[index];
  return (
    <section className="folio-section" aria-label="Design influences">
      <div>
        <h2>Design influences</h2>
        <Artwork key={study.name} artist={study.name} />
      </div>
      <div className="folio-prose">
        <ViewSwitcher
          label="Design influence"
          variant="filter"
          items={studies.map(({ name }) => name)}
          selected={study.name}
          onSelect={(_, i) => select(i)}
        />
        <Link kind="external" href={study.source} label={study.work} />
        <p>{study.look}</p>
        <p>{study.tryIt}</p>
        <Link {...storyLink('foundations-brand--studies')} label="Explore the Brand studies" />
      </div>
    </section>
  );
}

function SpatialStudy() {
  return (
    <main className="kit folio">
      <header className="kit-heading">
        <h1>Spatial composition</h1>
        <p>
          Give a coding agent a page and a task. Ask where the eye lands first, then check the
          distance to the next thing a visitor needs to see.
        </p>
      </header>
      <DesignInfluences studies={spatialStudies} />
      <section className="folio-section">
        <h2>How to use it</h2>
        <div className="folio-prose">
          <p>
            Share a page or screenshot and the task a visitor needs to complete. The skill traces
            the reading path, identifies competing focal points and proposes a layout for each
            screen size.
          </p>
          <blockquote>
            Use $spatial-composition to review the landing page. Where would you show the demos
            together? Where would you give one the whole frame? Check the choice on a phone.
          </blockquote>
          <Link
            {...storyLink('foundations-brand--experience-design')}
            label="Compare the two layouts"
          />
        </div>
      </section>
      <Package name="spatial-composition" source={spatial} />
    </main>
  );
}

const openingForms = forms.slice(0, 3);

function LightStudy() {
  return (
    <main className="kit folio">
      <header className="kit-heading">
        <h1>Light forms</h1>
        <p>
          I start with the silhouette. A drawing can look beautiful at full size and disappear next
          to a line of text. Try matching the small marks to the prints above them.
        </p>
      </header>
      <div className="light-specimens">
        {openingForms.map(({ name, agent }) => (
          <figure key={agent}>
            {name === 'Halo' ? (
              <div className="brand-gesture">
                <LightSurface plan={{ ...defaults, edit: 'Soft' }} agent={agent} live />
              </div>
            ) : (
              <LightPrint agent={agent} />
            )}
            <figcaption>
              <Bot agent={agent} size="message" />
              {name}
            </figcaption>
          </figure>
        ))}
      </div>
      <DesignInfluences studies={lightStudies} />
      <section className="folio-section">
        <h2>Apply the skill</h2>
        <div className="folio-prose">
          <p>
            Start with a role and the smallest size the mark needs to work at. The download includes
            three reference prints and the Canvas code for drawing variations.
          </p>
          <blockquote>
            Use $luma-light-forms to design an identity for a code reviewer. Keep the focal point
            clear and compare its silhouette with the other agents at 24 px.
          </blockquote>
          <Link
            {...storyLink('foundations-brand--agent-signatures')}
            label="Inspect the paths and motion"
          />
        </div>
      </section>
      <Package name="luma-light-forms" source={light} />
    </main>
  );
}
export const SpatialComposition: StoryObj<typeof meta> = {
  name: 'Spatial composition',
  render: () => <SpatialStudy />,
};
export const LumaLightForms: StoryObj<typeof meta> = {
  name: 'Luma light forms',
  render: () => <LightStudy />,
};
