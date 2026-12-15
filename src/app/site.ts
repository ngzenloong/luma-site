// One public origin for prerendered pages, share cards and the crawler files.
export const homeUrl = 'https://luma.zhenlong.design/';
export const repositoryUrl = 'https://github.com/ngzenloong/luma-site';
export const author = { label: 'Zhenlong', href: 'https://zhenlong.design/' };
export const linkedInProfile = {
  label: 'Zhenlong on LinkedIn',
  href: 'https://www.linkedin.com/in/zhenlongwu/',
};
export const installCommand = 'npm install -g @luma/cli';
export const systemUrl = homeUrl + 'storybook/';
export const sharePath = 'brand/luma-share.png';
export const shareImage = homeUrl + sharePath;
export const shareAlt = 'A Cobalt aurora above the words “Your AI coding team. One conversation.”';

// KiB transferred on first visit. Fonts are already compressed.
export const openingBudget = { scripts: 225, styles: 30, priorityFonts: 200 } as const;
