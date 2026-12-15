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
import { LightPrint } from '../rendering/light-forms/LightPrint';
import { Photograph } from './Photograph';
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

function SpatialInfluences() {
  const names = ['Tadao Ando', 'James Turrell'];
  const [index, select] = useState(0);
  return (
    <section className="folio-section" aria-label="Design influences">
      <div>
        <h2>Design influences</h2>
        <Photograph turrell={index === 1} />
      </div>
      <div className="folio-prose">
        <ViewSwitcher
          label="Design influence"
          variant="filter"
          items={names}
          selected={names[index]}
          onSelect={(_, i) => select(i)}
        />
        {index === 0 ? (
          <>
            <p>
              <strong>Tadao Ando · Where does the eye land?</strong>
            </p>
            <p>
              In the <Link kind="external" href={sources.church} label="Church of the Light" />, the
              expanse of bare concrete gives a thin opening extraordinary weight. Trace the light
              across the wall. Notice where your eye stops.
            </p>
            <p>
              In luma, the gap between the chapter title and the workspace gives the title a clear
              starting point. The smaller gap beneath it keeps the explanation close.
            </p>
          </>
        ) : (
          <>
            <p>
              <strong>James Turrell · What changes at the edge?</strong>
            </p>
            <p>
              In <Link kind="external" href={sources.skyspace} label="Dividing the Light" />, the
              canopy frames a patch of sky. Compare the warm and cool views. Notice how the edge
              changes your reading of the opening.
            </p>
            <p>
              In luma, the workspace holds its position as the surrounding light shifts from Glacier
              to Amber. The change marks the move from Build to Refine.
            </p>
            <Link {...storyLink('foundations-brand--rhythm')} label="See the reading rhythm" />
          </>
        )}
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
          This skill helps a coding agent decide where the eye should land, what belongs together
          and how a reader moves through a page.
        </p>
      </header>
      <SpatialInfluences />
      <section className="folio-section">
        <h2>How to use it</h2>
        <div className="folio-prose">
          <p>
            Share a page or screenshot and the task a visitor needs to complete. The skill traces
            the reading path, identifies competing focal points and proposes a layout for each
            screen size.
          </p>
          <blockquote>
            Use $spatial-composition to review this product tour. Keep the current question close to
            its answer. Show where the eye should move next on desktop and mobile.
          </blockquote>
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
          How do you recognize who spoke before you read the name? This skill gives each agent a
          silhouette that survives the move from a full print to a small avatar.
        </p>
      </header>
      <div className="light-specimens">
        {openingForms.map(({ name, agent }) => (
          <figure key={agent}>
            <LightPrint agent={agent} />
            <figcaption>
              <Bot agent={agent} size="message" />
              {name}
            </figcaption>
          </figure>
        ))}
      </div>
      <section className="folio-section">
        <h2>One family, distinct silhouettes</h2>
        <div className="folio-prose">
          <p>
            Halo has a solid core. Prism cuts a hexagonal opening through bands of light. Flare
            leaves a wedge of darkness between its rays.
          </p>
          <p>
            The skill keeps the spectrum, soft edges and fine grain consistent. Shape carries the
            identity, even when motion stops.
          </p>
          <Link
            {...storyLink('foundations-brand--agent-signatures')}
            label="Explore the drawing techniques"
          />
        </div>
      </section>
      <section className="folio-section">
        <h2>Apply the skill</h2>
        <div className="folio-prose">
          <p>
            Give your coding agent the role, the reference forms and the smallest size the artwork
            needs to support. The package includes the instructions, three reference prints and the
            Canvas drawing code.
          </p>
          <blockquote>
            Use $luma-light-forms to design an identity for a code reviewer. Keep the focal point
            clear and compare its silhouette with the other agents at 24 px.
          </blockquote>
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
