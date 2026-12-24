import type { PointerEvent } from "react";

function resetTilt({ currentTarget }: PointerEvent<HTMLElement>) {
  currentTarget.style.removeProperty("--rx");
  currentTarget.style.removeProperty("--ry");
}

function tilt(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" ||
      !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;

  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  const angle = (ratio: number) => Math.max(-5, Math.min(5, (ratio - .5) * 10)) + "deg";
  card.style.setProperty("--rx", angle((rect.bottom - event.clientY) / rect.height));
  card.style.setProperty("--ry", angle((event.clientX - rect.left) / rect.width));
}

export const cardTilt = {
  onPointerMove: tilt,
  onPointerLeave: resetTilt,
  onPointerCancel: resetTilt,
};
