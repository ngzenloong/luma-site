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
        <h1>Does replay erase a draft?</h1>
        <p>
          Load the sample, press Enter to send it, then type a second message without sending it.
          You should see one reply and your draft should stay in the input.
        </p>
      </header>
      <GuestProject copy={copy} visit={setScene}>
        <ConversationState />
        <div className="kit-workspace">
          <Workspace scene={scene} question={copy.hero.question} />
        </div>
      </GuestProject>
      <p>
        Playwright repeats this on the landing page. After one full loop, it checks that the sent
        message appears once and the draft is unchanged. Check for focus or scroll jumps in the
        preview.
      </p>
    </main>
  );
}
