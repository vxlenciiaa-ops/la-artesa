import type { CSSProperties } from "react";

// Posición horizontal (%), diámetro (px), duración y desfase (s), deriva (px).
const embers = [
  [5, 2, 12, -3, 21], [14, 3, 10, -8, -18], [24, 2, 13, -2, 28],
  [34, 2, 11, -9, 20], [41, 3, 9, -4, -26], [46, 2, 8, -1, 16],
  [50, 4, 12, -7, 37], [54, 2, 7, -5, -24], [58, 3, 10, -6, 18],
  [61, 2, 13, -11, 34], [65, 3, 9, -2.6, -29], [69, 2, 8, -6.2, 16],
  [74, 4, 11, -3.8, 24], [78, 2, 12, -9.5, -36], [82, 3, 7, -1.6, 29],
  [87, 2, 10, -5.7, -17], [92, 3, 13, -10.2, 20], [96, 2, 9, -4.4, -30],
];

export default function Embers() {
  return (
    <div className="embers" aria-hidden="true">
      {embers.map(([left, size, duration, delay, drift]) => (
        <i key={left} style={{
          left: left + "%",
          width: size,
          height: size,
          animationDuration: duration + "s",
          animationDelay: delay + "s",
          "--drift": drift + "px",
        } as CSSProperties} />
      ))}
    </div>
  );
}
