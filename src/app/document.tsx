import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { Landing } from '../landing/Landing';
import { loadLanding } from '../content/read';
import { literalToken } from '../ui/foundations/css-values';
import palette from '../ui/foundations/palette.css?raw';
import { homeUrl, systemUrl, shareImage, shareAlt } from './site';

export const publicPages = [homeUrl, systemUrl];

const themeColor = literalToken(palette, '--paper');
const scrollPolicy = `history.scrollRestoration = 'manual';
if (location.hash && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  history.replaceState(history.state, '', location.pathname + location.search);
}`;

type Assets = { entry: string; styles?: string; preload?: string[] };

export function render({ entry, styles, preload = [] }: Assets) {
  const copy = loadLanding();
  const { title, description } = copy.meta;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'luma.',
    url: homeUrl,
    inLanguage: 'en',
    description,
    image: shareImage,
  };
  const data = JSON.stringify(copy).replaceAll('<', '\\u003c');
  const page = renderToString(<Landing copy={copy} />);
  const shell = renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <script>{scrollPolicy}</script>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {styles && <link rel="preload" href={styles} as="style" fetchPriority="high" />}
        <meta name="theme-color" content={themeColor} />
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={homeUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="luma." />
        <meta property="og:url" content={homeUrl} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={shareImage} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={shareAlt} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={shareImage} />
        <meta name="twitter:image:alt" content={shareAlt} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replaceAll('<', '\\u003c') }}
        />
        <link rel="icon" href="/brand/luma-micro.svg" />
        {['rationalist-300', 'rationalist-500', 'norms-400'].map((font) => (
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
