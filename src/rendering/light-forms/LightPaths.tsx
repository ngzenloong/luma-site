import { formFor } from './light-forms';
import { lightGeometry } from './light-geometry';

export default function LightPaths({ name }: { name: string }) {
  const { agent } = formFor(name);
  const marks = lightGeometry(agent, 1000);
  return (
    <svg className="form-paths" viewBox="-500 -500 1000 1000" aria-hidden>
      {marks.map(({ path }, i) => (
        <path key={i} d={path} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
