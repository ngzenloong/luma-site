import './wordmark.css';

export function BrandText({
  animate = false,
  heading = false,
}: {
  animate?: boolean;
  heading?: boolean;
}) {
  return (
    <span
      className="brand-type"
      data-blink={animate || undefined}
      role={heading ? 'heading' : undefined}
      aria-level={heading ? 1 : undefined}
    >
      luma<span className="brand-period">.</span>
    </span>
  );
}

export function Wordmark({
  placement = 'header',
  onHome,
  heading,
}: {
  placement?: 'header' | 'footer';
  heading?: boolean;
  onHome?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <a
      data-fade
      href="#top"
      onClick={onHome}
      className="brand"
      data-wordmark={placement}
      aria-label="luma home"
    >
      <BrandText animate heading={heading} />
    </a>
  );
}
