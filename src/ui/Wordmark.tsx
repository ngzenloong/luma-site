import './wordmark.css';

export function BrandText({
  variant = 'site',
  animate = false,
  heading = false,
}: {
  variant?: 'site' | 'toolbar' | 'gallery' | 'masthead' | 'signature';
  animate?: boolean;
  heading?: boolean;
}) {
  return (
    <span
      className="brand-type"
      data-wordmark={variant}
      data-blink={animate || undefined}
      role={heading ? 'heading' : undefined}
      aria-level={heading ? 1 : undefined}
    >
      luma<span className="brand-period">.</span>
    </span>
  );
}

export function Wordmark({
  onHome,
  heading,
}: {
  heading?: boolean;
  onHome?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <a data-fade href="#top" onClick={onHome} className="brand" aria-label="luma home">
      <BrandText animate heading={heading} />
    </a>
  );
}
