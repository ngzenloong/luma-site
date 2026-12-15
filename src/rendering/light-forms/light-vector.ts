import type { AgentId } from '../../demo/gallery';
import { edgeBlur, lightGeometry } from './light-geometry.ts';
import type { Surface } from './light-surface';
const ns = 'http://www.w3.org/2000/svg';
let index = 0;
function element<T extends keyof SVGElementTagNameMap>(
  tag: T,
  attrs: Record<string, string | number>,
) {
  const el = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  return el;
}
export function vectorSurface(host: HTMLElement, agent: AgentId, diameter: number): Surface {
  const id = 'light-' + ++index + '-';
  const root = element('svg', { viewBox: '-500 -500 1000 1000', 'aria-hidden': 'true' });
  const defs = element('defs', {});
  const form = element('g', { id: id + 'form' });
  const gradients = new Map<object, string>();
  for (const { path, ink, alpha, stroke } of lightGeometry(agent, diameter)) {
    let color: string;
    if (typeof ink === 'string') color = ink;
    else {
      let ref = gradients.get(ink);
      if (!ref) {
        ref = id + 'gradient' + gradients.size;
        gradients.set(ink, ref);
        const [x, y, u, v] = ink.points;
        const options = { id: ref, gradientUnits: 'userSpaceOnUse' };
        const ramp =
          ink.kind === 'linear'
            ? element('linearGradient', { ...options, x1: x, y1: y, x2: u, y2: v })
            : element('radialGradient', { ...options, cx: x, cy: y, r: u });
        for (const [offset, hex] of ink.stops) {
          const opacity = hex.length === 9 ? parseInt(hex.slice(7), 16) / 255 : 1;
          ramp.append(
            element('stop', { offset, 'stop-color': hex.slice(0, 7), 'stop-opacity': opacity }),
          );
        }
        defs.append(ramp);
      }
      color = 'url(#' + ref + ')';
    }
    const attrs: Record<string, string | number> = {
      d: path,
      opacity: alpha,
      fill: stroke ? 'none' : color,
    };
    if (stroke) {
      attrs.stroke = color;
      attrs['stroke-width'] = stroke;
    }
    form.append(element('path', attrs));
  }
  defs.append(form);
  root.append(defs);
  const layers = [0, 1, 2].map((channel) => {
    const filter = element('filter', {
      id: id + channel,
      'color-interpolation-filters': 'sRGB',
      x: '-24%',
      y: '-24%',
      width: '148%',
      height: '148%',
    });
    const values = Array.from({ length: 20 }, (_, i) =>
      i === channel * 6 || i === 18 ? 1 : 0,
    ).join(' ');
    filter.append(
      element('feGaussianBlur', { stdDeviation: edgeBlur(agent, diameter) }),
      element('feColorMatrix', { values }),
    );
    defs.append(filter);
    const group = element('g', { filter: 'url(#' + id + channel + ')' });
    group.append(element('use', { href: '#' + id + 'form' }));
    group.style.mixBlendMode = 'screen';
    root.append(group);
    return group;
  });
  host.replaceChildren(root);
  return {
    engine: 'SVG',
    draw(x, y, scale, d) {
      for (const [i, group] of layers.entries()) {
        const z = 1 + (i - 1) * 0.055;
        group.setAttribute(
          'transform',
          'translate(' +
            (x + d * (i - 1)) * 1000 * z +
            ' ' +
            y * 1000 * z +
            ') scale(' +
            scale +
            ')',
        );
      }
    },
    dispose() {
      root.remove();
    },
  };
}
