import { useCallback, useEffect, useState } from "react";

const KEY = "plotnest:favorites";
const EVENT = "plotnest:favorites-changed";

const read = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// Saved listings, stored in the browser and shared across components/tabs.
export default function useFavorites() {
  const [favorites, setFavorites] = useState(read);

  useEffect(() => {
    const sync = () => setFavorites(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = useCallback((listing) => {
    const current = read();
    const exists = current.some((f) => f._id === listing._id);
    const next = exists
      ? current.filter((f) => f._id !== listing._id)
      : [...current, listing].slice(-50);
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
    return !exists;
  }, []);

  const isFavorite = useCallback((id) => favorites.some((f) => f._id === id), [favorites]);

  return { favorites, toggle, isFavorite };
}
