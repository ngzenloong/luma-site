import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { Landing } from '../landing/Landing';
import { loadLanding } from '../content/read';
import { literalToken } from '../ui/foundations/css-values';
import palette from '../ui/foundations/palette.css?raw';

const themeColor = literalToken(palette, '--paper');
const scrollPolicy = `history.scrollRestoration = 'manual';
if (location.hash && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  history.replaceState(history.state, '', location.pathname + location.search);
}`;

type Assets = { entry: string; styles?: string; preload?: string[] };

export function render({ entry, styles, preload = [] }: Assets) {
  const copy = loadLanding();
  const data = JSON.stringify(copy).replaceAll('<', '\\u003c');
  const page = renderToString(<Landing copy={copy} />);
  const shell = renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <script>{scrollPolicy}</script>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content={themeColor} />
        <title>{copy.meta.title}</title>
        <meta name="description" content={copy.meta.description} />
        <link rel="icon" href="/brand/luma-micro.svg" />
        {[
          'rationalist-300',
          'rationalist-400',
          'rationalist-500',
          'norms-400',
          'norms-500',
          'norms-mono-400',
        ].map((font) => (
          <link
            key={font}
            rel="preload"
            href={'/fonts/' + font + '.woff2'}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
        <link rel="stylesheet" href="/fonts/primary.css" />
        {styles && <link rel="stylesheet" href={styles} />}
        {preload.map((href) => (
          <link key={href} rel="modulepreload" href={href} />
        ))}
        <script type="module" async src={entry} />
      </head>
      <body>
        <div id="app" dangerouslySetInnerHTML={{ __html: page }} />
        <script id="page-data" type="application/json" dangerouslySetInnerHTML={{ __html: data }} />
      </body>
    </html>,
  );
  return '<!doctype html>' + shell;
}
