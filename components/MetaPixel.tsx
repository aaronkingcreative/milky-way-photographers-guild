'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { shouldSkipTrackingPath } from '@/lib/analytics/tracking-paths';

// Pixel stub and init live in MetaPixelBootstrap (head). PageView on each navigation also goes to first-party /api/track.
// Lead is fired from AuthForm with a shared event_id (CAPI already sent on the server; browser only here).
export const META_PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID || '').trim();
const TRACK_ENDPOINT = process.env.NEXT_PUBLIC_TRACK_ENDPOINT || 'https://onlinecourses.photogadventures.com/api/track';

type Fbq = (...args: unknown[]) => void;

function randomId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function cookie(name: string) {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : undefined;
}

function visitorId() {
  try {
    let id = window.localStorage.getItem('pa_vid');
    if (!id) {
      id = randomId();
      window.localStorage.setItem('pa_vid', id);
    }
    document.cookie = `pa_vid=${encodeURIComponent(id)};path=/;max-age=31536000;SameSite=Lax`;
    return id;
  } catch {
    return 'no-storage';
  }
}

function clickId() {
  const existing = cookie('_fbc');
  if (existing) return existing;
  try {
    const fbclid = new URL(window.location.href).searchParams.get('fbclid');
    if (!fbclid) return undefined;
    const fbc = `fb.1.${Date.now()}.${fbclid}`;
    document.cookie = `_fbc=${encodeURIComponent(fbc)};path=/;max-age=${90 * 24 * 3600};SameSite=Lax`;
    return fbc;
  } catch {
    return undefined;
  }
}

function withFbq(cb: (fbq: Fbq | null) => void, waitMs = 1500) {
  const now = () => (window as unknown as { fbq?: Fbq }).fbq;
  const found = now();
  if (found) {
    cb(found);
    return;
  }
  const start = Date.now();
  const i = window.setInterval(() => {
    const fbq = now();
    if (fbq || Date.now() - start >= waitMs) {
      window.clearInterval(i);
      cb(fbq ?? null);
    }
  }, 20);
}

function waitForFbp(ms = 400): Promise<string | undefined> {
  const existing = cookie('_fbp');
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      const value = cookie('_fbp');
      if (value || Date.now() - start >= ms) resolve(value);
      else setTimeout(tick, 40);
    };
    tick();
  });
}

export function trackMeta(name: 'PageView' | 'Lead', eventId?: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined' || !META_PIXEL_ID) return;
  if (name === 'PageView' && shouldSkipTrackingPath(window.location.pathname)) return;
  const id = eventId || randomId();
  if (name === 'PageView') {
    try {
      window.__paPv = { path: window.location.pathname, eventId: id };
    } catch {
      /* ignore */
    }
  }
  withFbq((fbq) => {
    if (!fbq) return;
    try {
      fbq('track', name, params, { eventID: id });
    } catch {
      /* the pixel must never break the page */
    }
  });

  // Lead is already sent to CAPI from the signup action with this same event_id.
  if (name !== 'PageView') return;

  const url = new URL(window.location.href);
  const fbc = clickId() ?? null;
  void waitForFbp(400).then((fbp) => {
    try {
      const body = JSON.stringify({
        event: 'PageView',
        event_id: id,
        visitor_id: visitorId(),
        path: url.pathname,
        url: `${url.origin}${url.pathname}`,
        fbp: fbp ?? cookie('_fbp') ?? null,
        fbc,
        screen_w: window.innerWidth,
      });
      if (!navigator.sendBeacon || !navigator.sendBeacon(TRACK_ENDPOINT, new Blob([body], { type: 'text/plain' }))) {
        void fetch(TRACK_ENDPOINT, { method: 'POST', body, keepalive: true, mode: 'no-cors', headers: { 'content-type': 'text/plain' } }).catch(() => undefined);
      }
    } catch {
      /* tracking must never break the page */
    }
  });
}

declare global {
  interface Window {
    __paPv?: { path: string; eventId: string };
  }
}

export function MetaPixel() {
  const pathname = usePathname();
  useEffect(() => {
    const page = typeof window !== 'undefined' ? window.location.pathname : pathname;
    if (shouldSkipTrackingPath(page)) return;
    if (typeof window !== 'undefined' && window.__paPv?.path === page) return;
    trackMeta('PageView');
  }, [pathname]);
  return null;
}
