import { repositoryUrl } from '../src/app/site';

export const storyHref = (id: string) => './?path=/story/' + id;
export const overviewHref = storyHref('overview--overview');
export const storyLink = (id: string) =>
  ({ kind: 'internal', href: storyHref(id), target: '_top' }) as const;
export const skillArchive = (name: 'spatial-composition' | 'luma-light-forms') =>
  './skills/' + name + '.zip';

// Keep line references tied to the reviewed version, even as the tests move.
const reviewed = repositoryUrl + '/blob/c2ee6f95239de3b27c6467d88cd2aa0ad0783f1b/';
const browserCases = reviewed + 'tests/browser/design-system.spec.ts';
export const sources = {
  componentRun: repositoryUrl + '/actions/runs/49565213387',
  radioRule: reviewed + 'tests/design-system.test.mjs#L89-L112',
  menuRule: reviewed + 'tests/design-system.test.mjs#L38-L56',
  botProps: reviewed + 'src/rendering/light-forms/Bot.tsx#L8-L11',
  linkCheck: browserCases + '#L172-L220',
  menuCheck: browserCases + '#L944-L973',
  botCheck: browserCases + '#L222-L241',
  geometry: repositoryUrl + '/blob/main/src/rendering/light-forms/light-geometry.ts',
  componentReview: repositoryUrl + '/pull/12',
  verification: repositoryUrl + '/actions/workflows/verify.yml',
  workflow: repositoryUrl + '/blob/main/.github/workflows/verify.yml',
  church: 'https://www.archdaily.com/101260/ad-classics-church-of-the-light-tadao-ando',
  skyspace: 'https://www.pomona.edu/museum/collections/james-turrell-skyspace',
  film: 'https://youtu.be/h4PxDv_CFS4',
  wilfred: 'https://www.getty.edu/publications/keepitmoving/case-studies/4-snow/',
  interruptions: 'https://dam.org/museum/artists_ui/artists/molnar-vera/interruptions/',
  molnar:
    'https://commons.wikimedia.org/wiki/File:Vera_Molnar._Interruptions_%C3%A0_recouvrements_from_1969.jpg',
  publicDomain: 'https://creativecommons.org/publicdomain/zero/1.0/',
} as const;
