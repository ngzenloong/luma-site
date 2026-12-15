import type { Meta, StoryObj } from '@storybook/react-vite';
import { useLayoutEffect, useRef, useState } from 'react';
import { ViewSwitcher } from '../ui/view-switcher/ViewSwitcher';
import { WorkspaceExample } from './WorkspaceExample';
import { Specimen } from '../../.storybook/Specimen';

const meta = {
  title: 'Foundations/Responsive scale',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
const notes = {
  Desktop: 'There’s room for a separate agent list, task descriptions and the branch name.',
  Tablet:
    'The agent list keeps the names and drops the task descriptions to give the conversation more space.',
  Phone: 'The agent list sits above the conversation so a message can use the full width.',
};

function Example({ start }: { start: keyof typeof notes }) {
  const [scale, setScale] = useState(start);
  const sample = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState(start);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const list = entry.target.querySelector<HTMLElement>('.crew');
      if (!list) return;
      const task = list.querySelector('small');
      setLayout(
        getComputedStyle(list).flexDirection === 'row'
          ? 'Phone'
          : task && getComputedStyle(task).display !== 'none'
            ? 'Desktop'
            : 'Tablet',
      );
    });
    observer.observe(sample.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <Specimen
      section="Foundations"
      title="Workspace scale"
      note="Start a draft and switch sizes. The controls follow the selected scale. The layout adapts to the available width."
      related={['Compare the page and workspace', 'brand-surfaces--across-surfaces']}
    >
      <ViewSwitcher
        label="Workspace scale"
        variant="filter"
        selected={scale}
        items={['Desktop', 'Tablet', 'Phone']}
        onSelect={setScale}
      />
      <p className="scale-note" aria-live="polite">
        {notes[layout]}
      </p>
      <div
        ref={sample}
        data-control-scale={scale.toLowerCase()}
        className="kit-workspace scale-workspace"
      >
        <WorkspaceExample scene="desktop" initialStep={4} />
      </div>
    </Specimen>
  );
}

export const Desktop: Story = { render: () => <Example start="Desktop" /> };
export const Tablet: Story = { render: () => <Example start="Tablet" /> };
export const Phone: Story = { render: () => <Example start="Phone" /> };
