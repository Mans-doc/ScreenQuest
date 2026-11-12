type OriginRequest = { origin: string | null; host: string | null; requestUrl: string; publicOrigin?: string };

function parseOrigin(value: string): URL | null {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    return url;
  } catch { return null; }
}

/** Next's internal request URL can use localhost even when the browser uses a LAN address. */
export function isAllowedRequestOrigin({ origin, host, requestUrl, publicOrigin }: OriginRequest): boolean {
  if (origin === null) return true; // Non-browser clients do not always send Origin.
  const supplied = parseOrigin(origin);
  if (!supplied) return false;
  if (publicOrigin) return supplied.origin === parseOrigin(publicOrigin)?.origin;
  const internal = new URL(requestUrl);
  // Host retains the address used by the browser. Do not trust arbitrary forwarded-host headers.
  const expected = parseOrigin(`${internal.protocol}//${host ?? internal.host}`);
  return supplied.origin === expected?.origin;
}
