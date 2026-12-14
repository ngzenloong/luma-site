import './wordmark.css';

export function BrandText({ animate = false }: { animate?: boolean }) {
  return (
    <span className="brand-type" data-blink={animate || undefined}>
      luma<span className="brand-period">.</span>
    </span>
  );
}

export function Wordmark({
  placement = 'header',
  onHome,
}: {
  placement?: 'header' | 'footer';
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
      <BrandText animate />
    </a>
  );
}
