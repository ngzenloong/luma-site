import './copy-emphasis.css';

const phrases =
  /\b(one conversation|team once|before they code|as they build|feels off|the fix|the source|one decision|on the go|will you build)\b/gi;

function copyRuns(text: string) {
  return text
    .split(phrases)
    .map((part, index) => ({ text: part, strong: index % 2 === 1 }))
    .filter((run) => run.text);
}

export function CopyEmphasis({ children }: { children: string }) {
  return copyRuns(children).map(({ text, strong }, i) =>
    strong ? (
      <strong className="copy-emphasis" key={i}>
        {text}
      </strong>
    ) : (
      text
    ),
  );
}
