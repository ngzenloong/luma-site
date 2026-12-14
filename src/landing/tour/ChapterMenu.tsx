import { useState, useEffect } from 'react';
import { DialogTrigger, Popover, Dialog } from 'react-aria-components';
import { chapters } from '../../demo/chapters';
import { useDemoAction } from '../../workspace/Project';
import { Button, PressButton } from '../../ui/button/Button';
import { Icon } from '../../ui/Icon';
import { pixels } from '../../ui/foundations/css-values';
import './chapter-menu.css';

type Props = { index: number; navigate: (index: number) => void };

export function ChapterMenu({ index, navigate }: Props) {
  const demo = useDemoAction();
  const [open, setOpen] = useState(false);
  const [spacing, setSpacing] = useState<{ offset: number; containerPadding: number }>();
  function changeOpen(next: boolean) {
    if (next) {
      const style = getComputedStyle(document.documentElement);
      setSpacing({
        offset: pixels(style.getPropertyValue('--chapter-menu-offset')),
        containerPadding: pixels(style.getPropertyValue('--chapter-menu-clearance')),
      });
    }
    setOpen(next);
  }
  useEffect(() => {
    if (!open) return;
    const query = matchMedia('(min-width: 851px)');
    const close = () => {
      if (query.matches) setOpen(false);
    };
    query.addEventListener('change', close);
    return () => query.removeEventListener('change', close);
  }, [open]);
  function visit(i: number) {
    setOpen(false);
    requestAnimationFrame(() => navigate(i));
  }
  return (
    <DialogTrigger isOpen={open} onOpenChange={changeOpen}>
      <PressButton aria-label="Menu" data-ui="menu-trigger">
        <Icon name={open ? 'x' : 'menu'} />
      </PressButton>
      <Popover data-ui="chapter-popover" placement="bottom end" {...spacing}>
        <Dialog aria-label="Product chapters">
          <nav aria-label="Jump to chapter">
            <PressButton
              aria-current={index === -1 ? 'location' : undefined}
              onPress={() => visit(-1)}
            >
              Overview
            </PressButton>
            {chapters.map((item, i) => (
              <PressButton
                key={item.key}
                aria-current={index === i ? 'location' : undefined}
                onPress={() => visit(i)}
              >
                {item.title}
              </PressButton>
            ))}
          </nav>
          {demo && (
            <div className="chapter-service">
              <Button
                {...demo}
                variant="service"
                serviceStatus="running"
                size="lg"
                onPress={() => {
                  setOpen(false);
                  requestAnimationFrame(demo.onPress);
                }}
              />
            </div>
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
