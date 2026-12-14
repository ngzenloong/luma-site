import { Link } from '../ui/link/Link';
import { sources } from '../../.storybook/links';
import { useState } from 'react';
import { ViewSwitcher } from '../ui/view-switcher/ViewSwitcher';

export function Photograph({ turrell }: { turrell: boolean }) {
  const [scene, set] = useState(0);
  const warm = scene === 0;
  const file = turrell
    ? 'Pomona_College_Skyspace_0' + (warm ? '2' : '4') + '.jpg'
    : 'Church_of_the_Light.jpg';
  const source = 'https://commons.wikimedia.org/wiki/File:' + file;
  return (
    <figure className="folio-photo">
      <img
        src={'./photographs/' + (turrell ? (warm ? 'sky2' : 'sky4') : 'ando') + '.jpg'}
        alt={
          turrell
            ? warm
              ? 'Blue sky framed by a salmon-colored canopy at dusk.'
              : 'A turquoise canopy around a pale sky above the courtyard.'
            : 'Two narrow shafts of daylight intersect across a bare concrete wall.'
        }
      />
      {turrell && (
        <ViewSwitcher
          label="Photograph"
          variant="filter"
          items={['Warm surround', 'Cool surround']}
          selected={warm ? 'Warm surround' : 'Cool surround'}
          onSelect={(_, i) => set(i)}
        />
      )}
      <figcaption className="kit-meta">
        {turrell ? 'Dividing the Light · Pomona College' : 'Church of the Light · Ibaraki, Japan'}
        <br />
        <Link
          kind="external"
          href={source}
          label={turrell ? 'Photo by Hannah Christenson' : 'Photo by Chun-Hung Eric Cheng'}
        />
        {' · '}
        <Link
          kind="external"
          href={'https://creativecommons.org/licenses/' + (turrell ? 'by-sa/4.0/' : 'by/2.0/')}
          label={turrell ? 'CC BY-SA 4.0' : 'CC BY 2.0'}
        />
        {turrell && (
          <>
            <br />
            Two viewpoints at dusk. Both the framing and the light change.
          </>
        )}
      </figcaption>
    </figure>
  );
}

export function Artwork({ artist }: { artist: string }) {
  const [unavailable, setUnavailable] = useState(false);
  if (artist === 'Tadao Ando' || artist === 'James Turrell')
    return <Photograph turrell={artist === 'James Turrell'} />;
  if (artist === 'Vera Molnár')
    return (
      <figure className="folio-photo">
        <img
          src="./photographs/molnar.jpg"
          alt="Two adjacent fields of short, angled lines interrupted by areas of white paper."
        />
        <figcaption className="kit-meta">
          Vera Molnár · Interruptions à recouvrements, 1969
          <br />
          <Link kind="external" href={sources.molnar} label="Wikimedia Commons" />
          {' · '}
          <Link kind="external" href={sources.publicDomain} label="CC0 listing" />
        </figcaption>
      </figure>
    );
  if (artist !== 'Thomas Wilfred') return null;
  return (
    <figure className="folio-photo">
      {!unavailable && (
        <img
          src="https://i.ytimg.com/vi/h4PxDv_CFS4/hqdefault.jpg"
          referrerPolicy="no-referrer"
          onError={() => setUnavailable(true)}
          alt="Lumia Suite, Opus 158"
        />
      )}
      <figcaption className="kit-meta">
        Thomas Wilfred · Lumia Suite, Opus 158
        <br />
        <Link
          kind="external"
          href={sources.film}
          label="Watch the Yale University Art Gallery film"
        />
        {' · '}
        <Link kind="external" href={sources.wilfred} label="Getty, fig. 4.9" />
      </figcaption>
    </figure>
  );
}
