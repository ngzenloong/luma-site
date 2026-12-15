import { useState } from 'react';
import copy from '../../content/landing.json';
import type { ChapterKey } from '../../demo/chapters';
import { GuestProject } from '../../workspace/GuestProject';
import { useProject, useProjectInputs } from '../../workspace/Project';
import { Workspace } from '../../workspace/Workspace';
import { Button } from '../../ui/button/Button';

function ConversationState() {
  const { messages } = useProject();
  const { draft, setDraft } = useProjectInputs();
  return (
    <div className="chat-evidence">
      <Button
        label="Load a sample"
        variant="secondary"
        size="sm"
        isDisabled={!!draft}
        onPress={() => setDraft('Can we add sound?')}
      />
      <output>
        Sent {messages.length} · Replies {messages.filter((item) => item.reply).length} ·{' '}
        {draft ? 'Draft in progress' : 'No draft'}
      </output>
    </div>
  );
}

export function ChatVerification() {
  const [scene, setScene] = useState<ChapterKey>('desktop');
  return (
    <main className="kit governance">
      <header className="kit-heading">
        <h1>Can I keep typing?</h1>
        <p>
          Send a message. Start a second one and leave it unsent. The first reply should arrive
          once, and your draft should survive playback. Press Play if motion is reduced.
        </p>
      </header>
      <GuestProject copy={copy} visit={setScene}>
        <ConversationState />
        <div className="kit-workspace">
          <Workspace scene={scene} question={copy.hero.question} />
        </div>
      </GuestProject>
      <p>
        The counts read the demo’s local session. CI repeats the sequence in Chrome and checks the
        draft after a full loop. During review, watch for a jump in focus or a lost reading
        position.
      </p>
    </main>
  );
}
