"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { applyTheme, parsePref, resolveTheme, THEME_KEY, type Theme, type ThemePref } from "./theme";

const QUERY = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  const mq = matchMedia(QUERY);
  mq.addEventListener("change", cb);
  // Another tab changed it.
  const onStorage = (e: StorageEvent) => e.key === THEME_KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    mq.removeEventListener("change", cb);
    window.removeEventListener("storage", onStorage);
  };
}

const readPref = () => parsePref(localStorage.getItem(THEME_KEY));
const readSystemDark = () => matchMedia(QUERY).matches;

/** The theme choice and the theme on screen. Keeps <html data-theme> in step when the system setting flips. */
export function useTheme() {
  const pref = useSyncExternalStore<ThemePref>(subscribe, readPref, () => "system");
  const systemDark = useSyncExternalStore(subscribe, readSystemDark, () => false);
  const theme: Theme = resolveTheme(pref, systemDark);

  // Read live values, not the render's: on the hydration pass the render still has the server's "light",
  // and applying that would undo the head script for a frame.
  useEffect(() => applyTheme(resolveTheme(readPref(), readSystemDark())), [theme]);

  const setPref = useCallback((next: ThemePref) => {
    if (next === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, next);
    for (const cb of listeners) cb();
  }, []);

  return { pref, theme, setPref };
}
