"use client";
import { useSyncExternalStore } from "react";
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("aster-preference", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("aster-preference", listener);
  };
}
export function usePreference(
  key: string,
  fallback: string,
): [string, (v: string) => void] {
  const id = "aster-" + key;
  const value = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(id) ?? fallback,
    () => fallback,
  );
  return [
    value,
    (v) => {
      localStorage.setItem(id, v);
      window.dispatchEvent(new Event("aster-preference"));
    },
  ];
}
