import { Form } from 'react-aria-components';
import { Field } from '../../ui/field/Field';
import { IconButton } from '../../ui/button/Button';
import { useLayoutEffect, useRef } from 'react';
import { agents, branch, type Panel } from '../../demo/gallery';
import { type Gallery } from '../../demo/plan';
import { useProject, useProjectInputs } from '../Project';
import { fileOrder, type GalleryFiles } from '../../demo/gallery-files';
import type { ChapterKey } from '../../demo/chapters';
import { Icon } from '../../ui/Icon';
import { ScrollArea } from '../ScrollArea';
import './preview-terminal.css';

type Props = {
  step: number;
  paired?: boolean;
  prepared?: boolean;
  plan: Gallery;
  files: GalleryFiles;
  open: (p: Panel) => void;
  stage: ChapterKey;
  ready: boolean;
};
export function PreviewTerminal({
  step,
  prepared = true,
  paired,
  plan,
  files,
  open,
  stage,
  ready,
}: Props) {
  const s = useProject();
  const { command, setCommand } = useProjectInputs();
  const output = useRef<HTMLElement>(null);
  const lines = [
    '$ luma init living-light',
    'Creating workspace…',
    'Branch  ' + branch,
    agents.length + ' agents connected',
    'Ready for planning',
  ].slice(0, paired ? Math.min(5, step + 2) : 5);
  if (!paired && stage !== 'plan')
    lines.push(
      '$ luma preview',
      plan.engine + ' · ' + plan.art + ' · ' + plan.motion,
      ready ? 'Preview ready' : 'Building gallery…',
    );
  if (stage === 'team' || s.run > 0)
    lines.push(
      '$ luma test',
      {
        pending: 'Measuring idle draws…',
        unavailable: 'Renderer unavailable. Retry with luma test.',
        fallback: 'Fallback renderer. Check the selected renderer before approval.',
        failed: 'Idle check failed',
        passed: 'Idle and wake checks passed',
      }[s.checkStatus],
    );
  useLayoutEffect(() => {
    if (output.current && (!paired || step > 0 || s.commands.length > 0))
      output.current.scrollTop = output.current.scrollHeight;
  }, [paired, s.commands, step, s.checkStatus]);
  function run(cmd: string) {
    const action = cmd.replace(/^luma\s+/, '').trim();
    let result = '';
    switch (action) {
      case 'init living-light':
        result = 'Workspace already initialized.';
        break;
      case 'status':
        result = [branch, plan.art + ' · ' + plan.motion, plan.engine].join('\n');
        break;
      case 'help':
        result =
          'luma status   Project details\nluma diff     Show changes\nluma preview  View gallery\nluma test     Run checks';
        break;
      case 'preview':
        result = ready ? 'Preview ready' : 'Preview available after Build.';
        if (ready) open('Preview');
        break;
      case 'diff':
        result = paired
          ? 'No changes yet.'
          : fileOrder
              .map((id) => files[id].path + ' +' + files[id].adds + ' -' + files[id].removes)
              .join('\n');
        if (!paired) open('Code');
        break;
      case 'test':
        result = ready ? 'Running gallery checks…' : 'Tests available after Build.';
        if (ready) {
          s.rerun();
          open('Tests');
        }
        break;
      default:
        result = 'Unknown command. Try luma help.';
    }
    s.setCommands((history) => [...history.slice(-24), '$ ' + cmd + '\n' + result]);
    setCommand('');
  }
  return (
    <aside className="preview-terminal" data-docked={!paired || undefined} aria-label="luma CLI">
      {prepared && (
        <>
          <div className="terminal-bar">
            <Icon name="terminal" size="inline" />
            <strong>luma CLI</strong>
            <span>{branch}</span>
            <IconButton
              size="condensed"
              aria-label="Show CLI commands"
              onPress={() => run('luma help')}
            >
              ?
            </IconButton>
          </div>
          <ScrollArea>
            <section
              className="terminal-output"
              tabIndex={0}
              aria-label="Command output"
              ref={output}
            >
              {[...lines, ...s.commands].map((line, i) => (
                <div
                  key={line + i}
                  className="terminal-line"
                  data-kind={line.startsWith('$') ? 'pass' : undefined}
                >
                  {line}
                </div>
              ))}
            </section>
          </ScrollArea>
          <Form
            data-ui="terminal-prompt"
            data-field-frame="inset"
            onSubmit={(e) => {
              e.preventDefault();
              run(command.trim() || 'luma status');
            }}
          >
            <span aria-hidden="true">$</span>
            <Field
              label="CLI command"
              variant="command"
              value={command}
              onChange={setCommand}
              maxLength={80}
              placeholder="luma status"
            />
            <IconButton size="condensed" type="submit" aria-label="Run CLI command">
              <Icon name="arrow" />
            </IconButton>
          </Form>
        </>
      )}
    </aside>
  );
}
