import type { ReactNode } from 'react';
import { Link } from '../src/ui/link/Link';
import { storyLink } from './links';

type Props = {
  title: string;
  section: 'Foundations' | 'Components' | 'Patterns' | 'Experiences';
  note?: string;
  related?: readonly [label: string, story: string];
  children: ReactNode;
};

export function Specimen({ section, title, note, related, children }: Props) {
  return (
    <main className="kit" data-section={section}>
      <header className="kit-heading">
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </header>
      {children}
      {related && (
        <div className="kit-related">
          <Link {...storyLink(related[1])} label={related[0]} />
        </div>
      )}
    </main>
  );
}
