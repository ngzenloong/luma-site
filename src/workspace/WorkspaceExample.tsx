import { useState, type ComponentProps } from 'react';
import copy from '../content/landing.json';
import { GuestProject } from './GuestProject';
import { Workspace } from './Workspace';

type Props = Pick<
  ComponentProps<typeof Workspace>,
  'scene' | 'initialStep' | 'autoPlay' | 'question'
>;

// A standalone story has no landing page scroll position to own the current chapter.
export function WorkspaceExample({
  scene: start,
  initialStep,
  autoPlay = false,
  question = copy.hero.question,
}: Props) {
  const [scene, visit] = useState(start);
  return (
    <GuestProject copy={copy} visit={visit}>
      <Workspace
        scene={scene}
        initialStep={scene === start ? initialStep : 0}
        question={question}
        autoPlay={autoPlay}
      />
    </GuestProject>
  );
}
