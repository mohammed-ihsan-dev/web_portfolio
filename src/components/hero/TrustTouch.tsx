'use client';

/**
 * First touch — press and hold the sculptural fingertip for 3 seconds.
 *
 * The ring is an HTML control pinned to the fingertip by the 3D scene (it
 * writes --tip-x/--tip-y each frame; see HeroScene). Progress is real elapsed
 * hold time. Releasing, cancelling, leaving the window or scrolling away
 * resets it smoothly. Completion is remembered for the session, so the hero
 * never asks twice and scrolling back up shows the same state.
 *
 * State lives in `bus.trust` (the director reads `done` for the character);
 * the section gets `data-trust` so CSS can reveal the message.
 */
import { useCallback, useEffect, useRef } from 'react';
import { bus } from '@/lib/scene-bus';
import { hero } from '@/data/site';
import styles from './TrustTouch.module.css';

const HOLD_MS = 3000;
const RESPONSE_MS = 1800;
const KEY = 'first-touch';
const R = 30;
const C = 2 * Math.PI * R;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function TrustTouch() {
  const root = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const holdStart = useRef(0);
  const live = useRef<HTMLParagraphElement>(null);

  const setState = useCallback((state: typeof bus.trust.state) => {
    bus.trust.state = state;
    root.current?.closest<HTMLElement>('[data-scene="hero-intro"]')?.setAttribute('data-trust', state);
  }, []);
  const paint = useCallback(() => {
    const el = root.current;
    if (!el) return;
    el.style.setProperty('--hold', bus.trust.hold.toFixed(4));
    // keep the progress arc visible while a released hold eases back to zero
    if (bus.trust.state === 'idle' && bus.trust.hold > 0) el.dataset.easing = '';
    else delete el.dataset.easing;
  }, []);

  /** One rAF loop for all transient phases (holding, easing back, the response). */
  const loop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    let prev = performance.now();
    const step = (now: number) => {
      const dt = now - prev;
      prev = now;
      const t = bus.trust;
      if (t.state === 'holding') {
        // scrolled away while holding: cancel
        if (bus.hero.progress > 0.02) {
          t.state = 'idle';
          setState('idle');
        } else {
          t.hold = Math.min(1, (now - holdStart.current) / HOLD_MS);
          if (t.hold >= 1) {
            setState('completing');
            holdStart.current = now;
            if (live.current) live.current.textContent = `${hero.trust.lines.join(' ')} ${hero.trust.sub}`;
            try {
              sessionStorage.setItem(KEY, '1');
            } catch {
              /* private mode: remembered for this page view only */
            }
          }
        }
      } else if (t.state === 'idle' && t.hold > 0) {
        t.hold = Math.max(0, t.hold - dt / 450); // eases back
      } else if (t.state === 'completing') {
        t.done = easeInOut(Math.min(1, (now - holdStart.current) / RESPONSE_MS));
        if (t.done >= 1) setState('completed');
      }
      paint();
      const busy = t.state === 'holding' || t.state === 'completing' || (t.state === 'idle' && t.hold > 0);
      if (busy) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, [paint, setState]);

  const start = useCallback(() => {
    if (bus.trust.state !== 'idle' || bus.hero.progress > 0.02) return;
    // resume from any partial progress that is still easing back
    holdStart.current = performance.now() - bus.trust.hold * HOLD_MS;
    setState('holding');
    loop();
  }, [loop, setState]);
  const release = useCallback(() => {
    if (bus.trust.state !== 'holding') return;
    setState('idle');
    loop();
  }, [loop, setState]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    bus.trust.el = el;
    let remembered = false;
    try {
      remembered = sessionStorage.getItem(KEY) === '1';
    } catch {
      /* ignore */
    }
    if (remembered) {
      bus.trust.hold = 1;
      bus.trust.done = 1;
      setState('completed');
    } else {
      bus.trust.hold = 0;
      bus.trust.done = 0;
      setState('idle');
    }
    paint();
    const cancel = () => release();
    const onVisibility = () => document.hidden && release();
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', onVisibility);
      // route change mid-hold: drop the partial hold, keep a completed one
      if (bus.trust.state !== 'completed') {
        bus.trust.state = bus.trust.done >= 1 ? 'completed' : 'idle';
        bus.trust.hold = bus.trust.done >= 1 ? 1 : 0;
      }
      bus.trust.el = null;
    };
  }, [paint, release, setState]);

  return (
    <div ref={root} className={styles.root} data-tip="hidden">
      <button
        type="button"
        className={styles.target}
        aria-label={hero.trust.label}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(e) => {
          if (e.key !== ' ' && e.key !== 'Enter') return;
          e.preventDefault(); // Space must not scroll the page
          if (!e.repeat) start();
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') release();
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg className={styles.ring} viewBox="0 0 72 72" aria-hidden="true">
          <circle className={styles.track} cx="36" cy="36" r={R} />
          <circle className={styles.hint} cx="36" cy="36" r={R} strokeDasharray={`${C * 0.22} ${C}`} />
          <circle className={styles.progress} cx="36" cy="36" r={R} strokeDasharray={C} style={{ strokeDashoffset: `calc(${C} * (1 - var(--hold, 0)))` }} />
        </svg>
        <span className={styles.dot} aria-hidden="true" />
      </button>
      <div className={`mono ${styles.label}`} aria-hidden="true">
        <span className={styles.action}>{hero.trust.action}</span>
        <span className={styles.duration}>{hero.trust.duration}</span>
      </div>
      <p className={styles.prompt}>{hero.trust.prompt}</p>
      <p ref={live} className="sr-only" aria-live="polite" />
    </div>
  );
}
