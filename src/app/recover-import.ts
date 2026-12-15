function entry(page: Document) {
  return page.querySelector('script[type="module"][src*="assets/"]')?.getAttribute('src');
}

let checking = false;

// A deployment can retire lazy chunks while their original page is still open.
export async function reloadIfUpdated(owner: Window) {
  const current = entry(document);
  if (!current || checking) return;
  checking = true;
  try {
    const response = await fetch(location.href, { cache: 'no-store', redirect: 'error' });
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return;
    const next = entry(new DOMParser().parseFromString(await response.text(), 'text/html'));
    if (next && next !== current) owner.location.reload();
  } catch {
    // Keep the original error visible when offline or redirected to sign in.
  } finally {
    checking = false;
  }
}
