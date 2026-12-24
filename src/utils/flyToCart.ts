let pulseTimer: number | undefined;

export function flyToCart(button: HTMLButtonElement) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches || !Element.prototype.animate) return;
  const cart = document.querySelector<HTMLElement>("[data-cart-link]");
  if (!cart) return;

  const start = button.getBoundingClientRect();
  const end = (cart.querySelector("svg") ?? cart).getBoundingClientRect();
  const x = start.left + start.width / 2;
  const y = start.top + start.height / 2;
  const dx = end.left + end.width / 2 - x;
  const dy = end.top + end.height / 2 - y;
  const dot = document.createElement("span");
  dot.className = "cart-flight";
  dot.setAttribute("aria-hidden", "true");
  dot.style.left = x - 8 + "px";
  dot.style.top = y - 8 + "px";
  document.body.append(dot);

  const flight = dot.animate([
    { transform: "translate(0,0) scale(1)" },
    { transform: `translate(${dx}px,${dy}px) scale(.45)` },
  ], { duration: 750, easing: "cubic-bezier(.2,.8,.2,1)" });

  const cancel = () => flight.cancel();
  motion.addEventListener("change", cancel);
  const cleanup = () => {
    motion.removeEventListener("change", cancel);
    dot.remove();
  };
  flight.oncancel = cleanup;
  flight.onfinish = () => {
    cleanup();
    if (!cart.isConnected || motion.matches) return;
    window.clearTimeout(pulseTimer);
    cart.classList.add("cart-pulse");
    pulseTimer = window.setTimeout(() => cart.classList.remove("cart-pulse"), 450);
  };
}
