import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TypeEntry } from './TypeEntry';
import { Button } from '../../ui/button/Button';

import copy from '../../content/landing.json';
import { Specimen } from '../../../.storybook/Specimen';
import { OpeningLead } from '../opening/Platforms';
import { OpeningStudy } from '../opening/OpeningStudy';
import { EasingStudy } from './EasingStudy';
import { MotionTokens } from './MotionTokens';
import './motion-study.css';

const meta = {
  title: 'Foundations/Motion',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const EasingCurves: Story = {
  name: 'Easing curves',
  render: () => (
    <Specimen section="Foundations" title="Easing curves">
      <EasingStudy />
    </Specimen>
  ),
};

export const OpeningAndChapters: Story = {
  name: 'Opening and chapters',
  render: () => (
    <Specimen section="Foundations" title="Opening and chapters">
      <OpeningStudy />
    </Specimen>
  ),
};

export const Tokens: Story = {
  name: 'Motion tokens',
  render: () => (
    <Specimen section="Foundations" title="Motion tokens">
      <MotionTokens />
    </Specimen>
  ),
};

function Replay() {
  const [run, setRun] = useState(0);
  return (
    <Specimen section="Foundations" title="Headline reveal">
      <div className="kit-motion">
        <div key={run} className="kit-motion-copy">
          <h2 className="opening-headline">
            <TypeEntry active emphasize>
              {copy.hero.first + ' ' + copy.hero.second}
            </TypeEntry>
          </h2>
          <OpeningLead description={copy.hero.description} enter />
        </div>
        <Button
          label="Replay headline"
          size="sm"
          variant="secondary"
          onPress={() => setRun((n) => n + 1)}
        />
      </div>
    </Specimen>
  );
}
export const ScrambleEntry: Story = { name: 'Headline reveal', render: () => <Replay /> };
