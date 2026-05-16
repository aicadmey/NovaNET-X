"use client";

import { useEffect, useRef } from "react";
import type {
  EnvironmentKey,
  MorphologyKey,
  SliderValues,
} from "@/lib/types";
import { DEFAULT_SLIDERS } from "@/lib/physics";

interface State {
  values: SliderValues;
  environment: EnvironmentKey | null;
  morphology: MorphologyKey | null;
}

function encodeState(s: State): string {
  return btoa(
    encodeURIComponent(
      JSON.stringify({
        v: s.values,
        e: s.environment,
        m: s.morphology,
      })
    )
  );
}

function decodeState(hash: string): Partial<State> | null {
  try {
    const obj = JSON.parse(decodeURIComponent(atob(hash)));
    return {
      values: { ...DEFAULT_SLIDERS, ...(obj.v ?? {}) },
      environment: obj.e ?? null,
      morphology: obj.m ?? null,
    };
  } catch {
    return null;
  }
}

/**
 * One-shot URL → state load on mount. Encoding happens only when the user
 * explicitly invokes `copyShareLink` — auto-syncing the URL on every render
 * caused router-level re-renders that loop with React state updates.
 */
export function useUrlState(applyOnce: (s: Partial<State>) => void) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    const raw = window.location.hash.replace(/^#/, "");
    if (!raw) return;
    const decoded = decodeState(raw);
    if (decoded) applyOnce(decoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export function copyShareLink(state: State): string {
  const encoded = encodeState(state);
  const url = `${window.location.origin}${window.location.pathname}#${encoded}`;
  try {
    if (window.history?.replaceState) {
      window.history.replaceState(null, "", `#${encoded}`);
    }
    navigator.clipboard.writeText(url);
  } catch {}
  return url;
}
