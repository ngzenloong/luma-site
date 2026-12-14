import { Link } from '../ui/link/Link';
import { storyLink } from '../../.storybook/links';
import { Artwork } from './Photograph';
import { useRef, useState } from 'react';
import essay from './identity.md?raw';
import { SpatialLight } from '../rendering/aurora/SpatialLight';
import { defaults } from '../demo/plan';
import { LightSurface } from '../rendering/light-forms/LightSurface';
import { LightPrint } from '../rendering/light-forms/LightPrint';
import { ChoiceButton } from '../ui/button/ChoiceButton';
import { Bot } from '../rendering/light-forms/Bot';
import { forms } from '../rendering/light-forms/light-forms';
import { agents } from '../demo/gallery';
import { BrandText } from '../ui/Wordmark';
import { ViewSwitcher } from '../ui/view-switcher/ViewSwitcher';
import './studies.css';

// The standalone essay owns the words. These stories supply the live specimens.
function section(name: string) {
  const text = essay.split('\n## ' + name + '\n')[1]?.split('\n## ')[0];
  if (!text) throw Error('Missing essay section ' + name);
  return text.trim().split('\n### ');
}
function Prose({ text }: { text: string }) {
  return (
    <div className="folio-prose">
      {text
        .trim()
        .split(/\n\n+/)
        .map((line) => (
          <p key={line}>
            {line.split(/(\*\*[^*]+\*\*|_[^_]+_|\[[^\]]+\]\([^)]+\))/).map((part, i) => {
              const link = part.match(/^\[(.+)\]\((https:\/\/.+)\)$/);
              if (link) return <Link key={i} kind="external" href={link[2]} label={link[1]} />;
              if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
              if (part.startsWith('_')) return <em key={i}>{part.slice(1, -1)}</em>;
              return part;
            })}
          </p>
        ))}
    </div>
  );
}
function articleText(part: string) {
  const [title, ...lines] = part.replace(/^### /, '').split('\n');
  return { title, body: lines.join('\n') };
}
function Article({ part }: { part: string }) {
  const { title, body } = articleText(part);
  return (
    <section className="folio-section">
      <div>
        <h2>{title}</h2>
        <Artwork key={title} artist={title} />
      </div>
      <Prose text={body} />
    </section>
  );
}
export function Identity() {
  const frame = useRef<HTMLDivElement>(null);
  const question = 'What shape could intelligence take?';
  const [voices, attention, quiet] = section('Brand').map(articleText);
  return (
    <main className="kit folio brand-essay">
      <header>
        <div className="folio-sky" ref={frame}>
          <SpatialLight frame={frame} scene="desktop" />
          <h1>{question}</h1>
        </div>
        <div className="brand-intro">
          <Prose text={section(question)[0]} />
        </div>
      </header>
      <section className="brand-voices">
        <div className="brand-chapter">
          <h2>{voices.title}</h2>
          <Prose text={voices.body} />
          <Link {...storyLink('foundations-brand--agent-signatures')} label="Meet the agents" />
        </div>
        <div className="brand-forms">
          {forms.map(({ name, agent }) => (
            <figure key={agent}>
              <LightPrint agent={agent} />
              <figcaption>{name}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="brand-attention">
        <figure>
          <div className="brand-gesture">
            <LightSurface plan={{ ...defaults, edit: 'Soft' }} agent="design" live />
          </div>
          <figcaption>Move your pointer or drag across Halo.</figcaption>
        </figure>
        <div className="brand-chapter">
          <h2>{attention.title}</h2>
          <Prose text={attention.body} />
        </div>
      </section>
      <section className="brand-quiet">
        <div className="brand-signature">
          <BrandText animate />
        </div>
        <div className="brand-chapter">
          <h2>{quiet.title}</h2>
          <Prose text={quiet.body} />
        </div>
      </section>
    </main>
  );
}
export function Experience() {
  const [start, ...rest] = section('Experience design');
  return (
    <main className="kit folio">
      <header className="kit-heading">
        <span className="kit-meta">Experience design</span>
        <h1>One thing at a time</h1>
      </header>
      <div className="folio-intro">
        <Prose text={start.slice(start.indexOf('\n'))} />
        <Link {...storyLink('skills--spatial-composition')} label="Explore spatial composition" />
      </div>
      {rest.map((part) => (
        <Article key={part} part={part} />
      ))}
    </main>
  );
}
export function References() {
  const [intro, ...readings] = section('Studies in light and space');
  const [index, set] = useState(0);
  const names = readings.map((r) => r.split('\n')[0]);
  return (
    <main className="kit folio">
      <header className="kit-heading">
        <h1>Studies in light and space</h1>
        <p>{intro}</p>
      </header>
      <ViewSwitcher
        label="Artist or architect"
        variant="filter"
        items={names}
        selected={names[index]}
        onSelect={(_, i) => set(i)}
      />
      <Article part={readings[index]} />
      <Link
        {...storyLink(index < 2 ? 'skills--spatial-composition' : 'skills--luma-light-forms')}
        label={index < 2 ? 'Explore spatial composition' : 'Explore light forms'}
      />
    </main>
  );
}
export function Signatures() {
  const [index, set] = useState(0);
  const form = forms[index];
  const role = agents.find((a) => a.id === form.agent)!;
  return (
    <main className="kit folio">
      <header className="kit-heading">
        <h1>A new shape for every agent</h1>
        <p>
          I wanted to be able to add a new agent tomorrow and have it feel at home in luma. So I
          built a skill that turns the way I draw light into a set of rules. The spectrum and soft
          edges hold the family together. The silhouette belongs to the individual.
        </p>
        <Link {...storyLink('skills--luma-light-forms')} label="Read the light forms skill" />
      </header>
      <div role="group" aria-label="Light form" className="folio-roster">
        {forms.map(({ agent, name }, i) => (
          <ChoiceButton
            key={agent}
            selected={index === i}
            onPress={() => set(i)}
            label={name}
            preview={<Bot size="choice" agent={agent} />}
          />
        ))}
      </div>
      <div className="folio-pair">
        <figure>
          <LightPrint agent={form.agent} />
          <figcaption className="kit-meta">Living Light · {form.name}</figcaption>
        </figure>
        <div>
          <h2>{role.name}</h2>
          <p>{form.description}</p>
          <div className="folio-speaker">
            <Bot agent={form.agent} size="summary" />
            {role.name} · {role.focus}
          </div>
          <p>At 24 px, can you still tell who’s speaking? That’s my first test for a new shape.</p>
        </div>
      </div>
    </main>
  );
}
