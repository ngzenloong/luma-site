import { useState, type ReactNode } from 'react';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import type { LandingCopy } from '../content/schema';
import type { ChapterKey } from '../demo/chapters';
import { script } from '../demo/gallery';
import { Navigation, ProjectProvider, type DemoTarget } from './Project';
import { Workspace } from './Workspace';
import './modal.css';

type Props = {
  children: ReactNode;
  copy: LandingCopy;
  visit?: (scene: ChapterKey) => void;
};

export function GuestProject({ children, copy, visit }: Props) {
  const [dialog, setDialog] = useState<{ open: boolean; entry: DemoTarget; scene: ChapterKey }>({
    open: false,
    entry: 'web',
    scene: 'desktop',
  });
  function openDemo(entry: DemoTarget) {
    setDialog({ open: true, entry, scene: entry === 'github' ? 'team' : 'desktop' });
  }

  function switchScene(scene: ChapterKey) {
    setDialog((view) => ({ ...view, scene }));
  }
  const pullRequest = dialog.entry === 'github' && dialog.scene === 'team';

  return (
    <ProjectProvider copy={copy}>
      <Navigation.Provider value={{ visit, openDemo, covered: dialog.open }}>
        {children}
      </Navigation.Provider>
      <ModalOverlay
        data-ui="overlay"
        isDismissable
        isOpen={dialog.open}
        onOpenChange={(open) => setDialog((view) => ({ ...view, open }))}
      >
        <Modal data-ui="workspace-modal">
          <Dialog aria-label={dialog.scene === 'team' ? 'Pull request demo' : 'Team chat demo'}>
            {({ close }) => (
              <Navigation.Provider value={{ visit: switchScene, covered: false }}>
                <Workspace
                  scope={dialog.entry}
                  scene={dialog.scene}
                  initialStep={pullRequest ? script.team.length - 1 : 0}
                  autoPlay={!pullRequest}
                  onClose={close}
                  question={copy.hero.question}
                />
              </Navigation.Provider>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </ProjectProvider>
  );
}
