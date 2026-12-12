"use client";

import { useSyncExternalStore } from "react";

const KEY = "daybench-sidebar";
/** Below this width the sidebar starts collapsed, so the calendar gets the room, until the person picks for themselves. */
const ROOMY = 1280;
const listeners = new Set<() => void>();

function subscribe(on: () => void) {
  listeners.add(on);
  window.addEventListener("resize", on);
  window.addEventListener("storage", on);
  return () => {
    listeners.delete(on);
    window.removeEventListener("resize", on);
    window.removeEventListener("storage", on);
  };
}

function collapsedNow() {
  const saved = localStorage.getItem(KEY);
  return saved ? saved === "collapsed" : window.innerWidth < ROOMY;
}

/** Whether the desktop sidebar is collapsed to icons, remembered on this device. The server render shows it open. */
export function useSidebar() {
  const collapsed = useSyncExternalStore(subscribe, collapsedNow, () => false);
  const setCollapsed = (next: boolean) => {
    localStorage.setItem(KEY, next ? "collapsed" : "expanded");
    listeners.forEach((on) => on());
  };
  return [collapsed, setCollapsed] as const;
}
