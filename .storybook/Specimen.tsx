import type { ReactNode } from 'react';

type Props = {
  title: string;
  section: 'Foundations' | 'Components' | 'Patterns' | 'Experiences';
  note?: string;
  children: ReactNode;
};

export function Specimen({ section, title, note, children }: Props) {
  return (
    <main className="kit" data-section={section}>
      <header className="kit-heading">
        {section !== 'Foundations' && <span className="kit-meta">{section}</span>}
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </header>
      {children}
    </main>
  );
}
