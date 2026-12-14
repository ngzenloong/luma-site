import { chapters, trackLength, readingLength } from '../../demo/chapters.ts';
export const unfoldDistance = chapters[1].start;

export function pinProgress(value: number, distance: number, pixelRatio: number) {
  const pixels = distance * pixelRatio;
  if (pixels <= 0 || value * pixels < 0.5) return 0;
  return (1 - value) * pixels < 0.5 ? 1 : value;
}

export function workspaceProgress(progress: number, total: number) {
  return Math.max(0, Math.min(1, (progress * total) / unfoldDistance));
}

export function chapterAt(progress: number, total: number, count: number) {
  if (workspaceProgress(progress, total) < 1) return 0;
  const position = progress * total;
  return Math.min(
    count - 1,
    chapters.findLastIndex((scene) => position >= scene.start),
  );
}
export function chapterStop(index: number, total: number) {
  if (index <= 0) return 0;
  const start = chapters[index].start;
  const end = chapters[index + 1]?.start ?? readingLength;
  return (start + (end - start) * 0.28) / total;
}

export const readingShare = 0.75;

function chapterFraction(index: number, progress: number) {
  const start = chapters[index].start;
  const end = chapters[index + 1]?.start ?? readingLength;
  return (progress * trackLength - start) / (end - start);
}

export function descriptionProgress(index: number, progress: number) {
  if (index <= 0 || index >= chapters.length) return 0;
  const light = chapterFraction(index, progress) / readingShare;
  return Math.round(1000 * Math.min(1, Math.max(0, light))) / 1000;
}
