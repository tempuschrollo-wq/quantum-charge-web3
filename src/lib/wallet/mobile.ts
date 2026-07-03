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
  return `https://phantom.app/ul/browse/${encodeURIComponent(pageUrl)}`;
}

export function shouldAutoConnectWallet(): boolean {
  return !isMobileDevice();
}
