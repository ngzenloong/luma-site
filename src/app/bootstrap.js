// Inlined before the server HTML. Keep native links and fragment navigation intact.
history.scrollRestoration = 'manual';
if (location.hash && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  history.replaceState(history.state, '', location.pathname + location.search);
}

(() => {
  const events = new AbortController();
  const options = { capture: true, signal: events.signal };
  // Only buttons depend on React here. Do not store event objects or form data.
  const button = (event) => event.target.closest?.('#app button[type="button"]:enabled');
  let pending;
  let held;
  let ready = false;

  function cancel() {
    held = pending = null;
    if (ready) events.abort();
  }

  function deliver() {
    // Remove the startup listeners before the ordinary button handler gets the click.
    events.abort();
    if (!pending?.getClientRects().length || pending.disabled || pending.closest('[inert]')) return;
    pending.focus({ preventScroll: true });
    pending.click();
  }

  document.addEventListener(
    'pointerdown',
    (event) => {
      cancel();
      if (!ready && event.isPrimary && event.button === 0) held = button(event);
    },
    options,
  );
  document.addEventListener('pointercancel', cancel, options);
  document.addEventListener('keydown', cancel, options);
  window.addEventListener('pagehide', cancel, options);
  window.addEventListener('hashchange', cancel, options);

  document.addEventListener(
    'click',
    (event) => {
      const target = button(event);
      if (!target || event.defaultPrevented || (ready && target !== held)) return cancel();
      // The press can straddle hydration. Only the completed click counts.
      event.stopPropagation();
      held = null;
      pending = target;
      if (ready) deliver();
    },
    options,
  );

  document.addEventListener(
    'luma:hydrated',
    () => {
      ready = true;
      if (!held) deliver();
    },
    options,
  );
})();
