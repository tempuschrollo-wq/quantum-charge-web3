const MOBILE_UA = /Android|iPhone|iPad|iPod|Mobile/i;

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return MOBILE_UA.test(navigator.userAgent);
}

type PhantomProvider = { isPhantom?: boolean };

export function isPhantomInjected(): boolean {
  if (typeof window === 'undefined') return false;
  const solana = (window as Window & { solana?: PhantomProvider }).solana;
  return Boolean(solana?.isPhantom);
}

export function getPhantomBrowseUrl(pageUrl = typeof window !== 'undefined' ? window.location.href : ''): string {
  const url = pageUrl || 'https://quantumcharge.fun';
  let ref = url;
  try {
    ref = new URL(url).origin;
  } catch {
    // use full url as ref fallback
  }
  const encodedUrl = encodeURIComponent(url);
  const encodedRef = encodeURIComponent(ref);
  // ref is required — without it Phantom often sends users to the app store / download page
  return `https://phantom.app/ul/browse/${encodedUrl}?ref=${encodedRef}`;
}

export function shouldAutoConnectWallet(): boolean {
  return !isMobileDevice();
}
