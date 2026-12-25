import { useSyncExternalStore } from "react";

const key = "la-artesa-favorites";
function read(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(ids) ? ids.filter(id => typeof id === "string") : [];
  } catch {
    return [];
  }
}

let favorites = read();
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach(listener => listener());
}
function sync(event: StorageEvent) {
  if (event.key === key || event.key === null) {
    favorites = read();
    notify();
  }
}
function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener("storage", sync);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("storage", sync);
  };
}
export function useFavorites() {
  return useSyncExternalStore(subscribe, () => favorites);
}
export function toggleFavorite(id: string) {
  favorites = favorites.includes(id) ? favorites.filter(item => item !== id) : [...favorites, id];
  try {
    localStorage.setItem(key, JSON.stringify(favorites));
  } catch {
    // Con almacenamiento bloqueado se conservan durante esta visita.
  }
  notify();
}
