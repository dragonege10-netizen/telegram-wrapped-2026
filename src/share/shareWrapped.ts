import { strFromU8, strToU8, unzlibSync, zlibSync } from 'fflate';
import type { ChatAnalyticsResult } from '../types/wrapped';

const HASH_PREFIX = '#w=';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): Uint8Array {
  let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/** Trim heavy non-approved moments and strip ephemeral blob URLs for sharing */
function compactAnalyticsForShare(
  analytics: ChatAnalyticsResult,
  includeImages: boolean
): ChatAnalyticsResult {
  const safeMedia =
    includeImages && analytics.liveMedia && analytics.liveMedia.enabled
      ? {
          enabled: true,
          photos: analytics.liveMedia.photos
            .filter((p) => p.selected !== false)
            .slice(0, 6),
          stickers: analytics.liveMedia.stickers.slice(0, 4),
          circles: analytics.liveMedia.circles
            .filter((c) => c.selected !== false)
            .slice(0, 4)
            .map((c) => ({
              ...c,
              videoUrl: undefined,
            })),
          voices: [],
        }
      : undefined;

  return {
    ...analytics,
    liveMedia: safeMedia,
    curatedMoments: analytics.curatedMoments.filter((m) => m.approved).slice(0, 12),
    nominations: analytics.nominations.filter((n) => n.approved).slice(0, 8),
    longestMessage: analytics.longestMessage
      ? {
          ...analytics.longestMessage,
          excerpt: analytics.longestMessage.excerpt.slice(0, 160),
        }
      : null,
  };
}

export async function createShortOrHashShareUrl(
  analytics: ChatAnalyticsResult,
  baseUrl?: string
): Promise<{ url: string; mode: 'short' | 'hash' }> {
  const compactWithMedia = compactAnalyticsForShare(analytics, true);
  const originAndPath =
    baseUrl || `${window.location.origin}${window.location.pathname}`;
  const cleanBase = originAndPath.endsWith('/') ? originAndPath : `${originAndPath}/`;

  const canTryLocalShareServer =
    typeof window !== 'undefined' &&
    window.location.protocol.startsWith('http') &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  if (canTryLocalShareServer) {
    try {
      const resp = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(compactWithMedia),
      });
      if (resp.ok) {
        const data = (await resp.json()) as { id?: string };
        if (data?.id) {
          return { url: `${cleanBase}?s=${encodeURIComponent(data.id)}`, mode: 'short' };
        }
      }
    } catch {
      // Fallback to hash encoding if no local share endpoint is available
    }
  }

  return {
    url: encodeWrappedToShareUrl(analytics, cleanBase),
    mode: 'hash',
  };
}

export async function fetchShortShareById(id: string): Promise<ChatAnalyticsResult | null> {
  try {
    const cleanId = id.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanId) return null;
    const resp = await fetch(`/api/share/${encodeURIComponent(cleanId)}`, {
      cache: 'no-store',
    });
    if (!resp.ok) return null;
    const parsed = (await resp.json()) as ChatAnalyticsResult;
    if (parsed && typeof parsed.totalMessages === 'number') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function encodeWrappedToShareUrl(
  analytics: ChatAnalyticsResult,
  baseUrl?: string
): string {
  const compact = compactAnalyticsForShare(analytics, false);
  const json = JSON.stringify({ v: 1, d: compact });
  const compressed = zlibSync(strToU8(json), { level: 9 });
  const encoded = toBase64Url(compressed);
  const originAndPath =
    baseUrl || `${window.location.origin}${window.location.pathname}`;
  return `${originAndPath}${HASH_PREFIX}${encoded}`;
}

export function decodeWrappedFromShareHash(hash: string): ChatAnalyticsResult | null {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  try {
    const payload = hash.slice(HASH_PREFIX.length).trim();
    if (!payload) return null;
    const compressed = fromBase64Url(payload);
    const json = strFromU8(unzlibSync(compressed));
    const parsed = JSON.parse(json) as { v?: number; d?: ChatAnalyticsResult };
    if (parsed && parsed.v === 1 && parsed.d && typeof parsed.d.totalMessages === 'number') {
      return parsed.d;
    }
    return null;
  } catch {
    return null;
  }
}

export function downloadWrappedBundleFile(analytics: ChatAnalyticsResult): void {
  const payload = {
    format: 'tg-wrapped-2026',
    version: 1,
    analytics: compactAnalyticsForShare(analytics, true),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slugA = analytics.personA.shortName.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-');
  const slugB = analytics.personB.shortName.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-');
  a.href = url;
  a.download = `wrapped-2026-${slugA}-${slugB}.tgwrapped`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates a self-contained single-file HTML card that works in any browser
 * directly from Telegram without tunnels, servers, or long URLs.
 */
export async function downloadStandaloneHtml(analytics: ChatAnalyticsResult): Promise<boolean> {
  try {
    let template = '';
    for (const candidateUrl of ['/api/share-template', './share-template.html']) {
      try {
        const resp = await fetch(candidateUrl, { cache: 'no-store' });
        if (resp.ok) {
          const text = await resp.text();
          if (text.includes('WRAPPED_SHARE_SLOT') || text.includes('root')) {
            template = text;
            break;
          }
        }
      } catch {
        // try next URL
      }
    }
    if (!template || template.length < 1000) return false;

    const compact = compactAnalyticsForShare(analytics, true);
    const safeJson = JSON.stringify(compact)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');

    const injectScript = `<script>window.__WRAPPED_SHARE__ = ${safeJson};</script>`;
    const html = template.includes('<!-- WRAPPED_SHARE_SLOT -->')
      ? template.replace('<!-- WRAPPED_SHARE_SLOT -->', () => injectScript)
      : template.replace('</body>', () => `${injectScript}\n</body>`);

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slugA = analytics.personA.shortName.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-');
    const slugB = analytics.personB.shortName.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-');
    a.href = url;
    a.download = `telegram-wrapped-2026-${slugA}-${slugB}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Downloads the empty standalone offline app HTML (with connect-src 'none')
 * so paranoid users can disconnect Wi-Fi / open the file directly from Downloads.
 */
export async function downloadOfflineAppHtml(): Promise<boolean> {
  try {
    let template = '';
    for (const candidateUrl of ['./standalone.html', './share-template.html', '/api/share-template']) {
      try {
        const resp = await fetch(candidateUrl, { cache: 'no-store' });
        if (resp.ok) {
          const text = await resp.text();
          if (text.includes('WRAPPED_SHARE_SLOT') || text.includes('root')) {
            template = text;
            break;
          }
        }
      } catch {
        // try next URL
      }
    }
    if (!template || template.length < 1000) return false;

    const blob = new Blob([template], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'telegram-wrapped-2026-offline.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

export function tryParseWrappedBundle(jsonText: string): ChatAnalyticsResult | null {
  try {
    const clean = jsonText.charCodeAt(0) === 0xfeff ? jsonText.slice(1) : jsonText;
    const parsed = JSON.parse(clean) as {
      format?: string;
      version?: number;
      analytics?: ChatAnalyticsResult;
    };
    if (
      parsed &&
      parsed.format === 'tg-wrapped-2026' &&
      parsed.analytics &&
      typeof parsed.analytics.totalMessages === 'number'
    ) {
      return parsed.analytics;
    }
    return null;
  } catch {
    return null;
  }
}
