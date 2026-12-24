import { useEffect, useRef } from "react";

// Se comparte el observador entre secciones y tarjetas, también las asíncronas.
let observer: IntersectionObserver | undefined;
const pending = new Set<Element>();

function stop(element: Element) {
  observer?.unobserve(element);
  pending.delete(element);
  if (!pending.size) {
    observer?.disconnect();
    observer = undefined;
  }
}

function show(element: Element) {
  element.classList.add("is-visible");
  stop(element);
}

export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const elements = root.matches(".reveal") ? [root] : Array.from(root.querySelectorAll(".reveal"));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const revealAll = () => elements.forEach(show);
    if (motion.matches || !("IntersectionObserver" in window)) {
      revealAll();
      return;
    }

    for (const element of elements) {
      if (element.classList.contains("is-visible")) continue;
      observer ??= new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) show(entry.target);
        }
      });
      pending.add(element);
      element.classList.add("reveal-ready");
      observer.observe(element);
    }

    motion.addEventListener("change", revealAll);
    return () => {
      motion.removeEventListener("change", revealAll);
      elements.forEach(stop);
    };
  }, []);

  return ref;
}
