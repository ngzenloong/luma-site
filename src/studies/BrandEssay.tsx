import { Link } from '../ui/link/Link';
import { sources, storyLink } from '../../.storybook/links';
import { Artwork } from './Photograph';
import { useEffect, useRef, useState } from 'react';
import essay from './identity.md?raw';
import { SpatialLight } from '../rendering/aurora/SpatialLight';
import { LandingSpecimen, landingStory, visitSection } from '../landing/LandingSpecimen';
import { defaults } from '../demo/plan';
import { LightSurface } from '../rendering/light-forms/LightSurface';
import { LightPrint } from '../rendering/light-forms/LightPrint';
import { ChoiceButton } from '../ui/button/ChoiceButton';
import { Bot } from '../rendering/light-forms/Bot';
import { forms } from '../rendering/light-forms/light-forms';
import LightPaths from '../rendering/light-forms/LightPaths';
import pathSource from '../rendering/light-forms/LightPaths.tsx?raw';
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
          <Link
            {...storyLink('foundations-brand--agent-signatures')}
            label="Explore the drawing rules"
          />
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
  const [intro, follow, browse, speakers, pace, mobile] =
    section('Experience design').map(articleText);
  const [doc, setDocument] = useState<Document>();
  const [position, setPosition] = useState(0);
  const tasks = [
    { ...follow, target: 'build' },
    { ...browse, target: 'more' },
    { ...speakers, target: 'team-call' },
  ] as const;
  useEffect(() => {
    const tools = doc?.querySelector('.tool-frame');
    const call = doc?.querySelector('.closing-call');
    if (!doc || !tools || !call) return;
    const observer = new IntersectionObserver(
      () => {
        const height = doc.documentElement.clientHeight;
        function reached(el: Element) {
          const rect = el.getBoundingClientRect();
          return rect.top + rect.height / 2 <= height;
        }
        setPosition(reached(call) ? 2 : reached(tools) ? 1 : 0);
      },
      { root: doc, threshold: [0, 0.5, 1] },
    );
    observer.observe(tools);
    observer.observe(call);
    return () => observer.disconnect();
  }, [doc]);
  const active = tasks[position];
  return (
    <main className="kit folio">
      <header className="kit-heading">
        <h1>{intro.title}</h1>
        <Prose text={intro.body} />
      </header>
      <section className="experience-study" aria-label="Live landing page">
        <div className="experience-controls">
          <ViewSwitcher
            variant="filter"
            label="Reading task"
            items={tasks.map((task) => task.title)}
            selected={active.title}
            isDisabled={!doc}
            onSelect={(_, i) => {
              if (doc) visitSection(doc, tasks[i].target);
            }}
          />
        </div>
        <p aria-live="polite">{active.body}</p>
        <LandingSpecimen start="build" onDocument={setDocument} />
        <div className="experience-open">
          <Link kind="external" href={landingStory + '#' + active.target} label="Open full size" />
        </div>
      </section>
      {[pace, mobile].map(({ title, body }) => (
        <section className="folio-section" key={title}>
          <h2>{title}</h2>
          <Prose text={body} />
        </section>
      ))}
      <div className="kit-line">
        <Link {...storyLink('foundations-brand--rhythm')} label="See the light change" />
        <Link
          {...storyLink('skills--spatial-composition')}
          label="Read the spatial composition skill"
        />
      </div>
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
const techniques = {
  Halo: 'I let the brightest band sit just inside the rim. The eye reads the blue center as a hollow space, even though the whole shape is a flat circle.',
  Prism:
    'I cut a hexagon out of horizontal bands and offset two passes of color. At icon size, fewer bands keep the opening clear.',
  Flare:
    'A full burst looked too even. Leaving a wedge of darkness below the center gives the light a direction.',
  Flux: 'I drew a fan of fine lines, then reflected it across a single bright point. The warm and cool halves meet at the narrowest part.',
  Bloom:
    'I rotated a single curved petal around a shared center. Its rounded edge gives the same spectrum a softer character.',
};

export function Signatures() {
  const [index, set] = useState(0);
  const [view, setView] = useState<'Print' | 'Paths' | 'Motion'>('Print');
  const form = forms[index];
  return (
    <main className="kit folio">
      <header className="kit-heading">
        <h1>Drawing with light</h1>
        <p>
          A new voice needs a shape you can recognize in a busy conversation. I keep the spectrum
          and change the geometry. These studies show how a cut, a reflection or a repeated curve
          gives the light a different character.
        </p>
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
          <div className="brand-gesture">
            {view === 'Print' ? (
              <LightPrint agent={form.agent} />
            ) : view === 'Paths' ? (
              <LightPaths name={form.name} />
            ) : (
              <LightSurface plan={{ ...defaults, edit: 'Soft' }} agent={form.agent} live />
            )}
          </div>
          <figcaption className="kit-meta">Living Light · {form.name}</figcaption>
        </figure>
        <div>
          <h2>{form.name}</h2>
          <p>{techniques[form.name]}</p>
          <ViewSwitcher
            variant="filter"
            label="Drawing stage"
            items={['Print', 'Paths', 'Motion']}
            selected={view}
            onSelect={setView}
          />
          {view === 'Print' && (
            <div className="folio-speaker">
              <Bot agent={form.agent} size="summary" />
              <span>Does the silhouette still read at message size?</span>
            </div>
          )}
          {view === 'Paths' && (
            <>
              <pre className="drawing-source">{`<LightPaths name="${form.name}" />`}</pre>
              <Link kind="external" href={sources.geometry} label="Read the drawing code" />
            </>
          )}
          {view === 'Motion' && (
            <p>
              Move your pointer or drag the light. Notice how it settles after you let go. Reduced
              motion keeps the print still.
            </p>
          )}
          <Link {...storyLink('skills--luma-light-forms')} label="Design another light form" />
        </div>
      </div>
      {view === 'Paths' && <pre className="drawing-source">{pathSource}</pre>}
    </main>
  );
}
