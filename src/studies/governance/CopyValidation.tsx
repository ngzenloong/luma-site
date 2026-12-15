import { useState } from 'react';
import { storyLink } from '../../../.storybook/links';
import { landingSchema } from '../../content/schema';
import { limits } from '../../content/limits';
import copy from '../../content/landing.json';
import { CopyEmphasis } from '../../landing/CopyEmphasis';
import { Button } from '../../ui/button/Button';
import { Field } from '../../ui/field/Field';
import { Link } from '../../ui/link/Link';

const suggestion = 'Meet your new team of AI coding agents.';

export function CopyValidation() {
  const [draft, setDraft] = useState(suggestion);
  const [preview, setPreview] = useState(copy.hero.first);
  const result = landingSchema.shape.hero.shape.first.safeParse(draft);
  return (
    <main className="kit governance">
      <header className="kit-heading">
        <h1>Headline validation</h1>
        <p>
          Shorten the first line to {limits.heroLine} characters or fewer, then select Preview
          headline. If the next edit is invalid, the preview keeps the last valid headline.
        </p>
      </header>
      <div className="review-pair">
        <div className="review-inputs">
          <Field
            label={'First line · ' + draft.trim().length + ' / ' + limits.heroLine}
            variant="labeled"
            multiline={false}
            value={draft}
            onChange={setDraft}
            error={result.error?.issues[0]?.message}
          />
          <div className="kit-line">
            <Button
              size="sm"
              label="Preview headline"
              isDisabled={!result.success}
              onPress={() => {
                if (result.success) setPreview(result.data);
              }}
            />
            <Button
              size="sm"
              variant="ghost"
              label="Reset"
              onPress={() => {
                setDraft(suggestion);
                setPreview(copy.hero.first);
              }}
            />
          </div>
        </div>
        <div className="review-headline" aria-live="polite">
          <h2 className="opening-headline">
            <CopyEmphasis>{preview + ' ' + copy.hero.second}</CopyEmphasis>
          </h2>
          <p className="opening-lead">{copy.hero.description}</p>
        </div>
      </div>
      <p>
        The editor and build validate <code>hero.first</code> with the same Zod schema. Check line
        breaks at phone width before publishing. This example never saves your edits.
      </p>
      <Link {...storyLink('content--editor')} label="Open the landing copy editor" />
    </main>
  );
}
