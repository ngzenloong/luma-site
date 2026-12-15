export const storyHref = (id: string) => './?path=/story/' + id;
export const overviewHref = storyHref('overview--overview');
export const storyLink = (id: string) =>
  ({ kind: 'internal', href: storyHref(id), target: '_top' }) as const;
export const skillArchive = (name: 'spatial-composition' | 'luma-light-forms') =>
  './skills/' + name + '.zip';

export const sources = {
  geometry:
    'https://github.com/ngzenloong/luma-site/blob/main/src/rendering/light-forms/light-geometry.ts',
  verification: 'https://github.com/ngzenloong/luma-site/actions/workflows/verify.yml',
  church: 'https://www.archdaily.com/101260/ad-classics-church-of-the-light-tadao-ando',
  skyspace: 'https://www.pomona.edu/museum/collections/james-turrell-skyspace',
  film: 'https://youtu.be/h4PxDv_CFS4',
  wilfred: 'https://www.getty.edu/publications/keepitmoving/case-studies/4-snow/',
  interruptions: 'https://dam.org/museum/artists_ui/artists/molnar-vera/interruptions/',
  molnar:
    'https://commons.wikimedia.org/wiki/File:Vera_Molnar._Interruptions_%C3%A0_recouvrements_from_1969.jpg',
  publicDomain: 'https://creativecommons.org/publicdomain/zero/1.0/',
} as const;
