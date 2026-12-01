import { Link } from "react-router-dom";

export default function Brand() {
  return (
    <Link className="brand" to="/" aria-label="La Artesa, inicio">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 42 42" fill="none">
          <path d="M7 17.5 21 7l14 10.5v16H7v-16Z" />
          <path d="M15 33.5V22h12v11.5M4.5 17 21 4l16.5 13M12 17.5h.1M21 17.5h.1M30 17.5h.1" />
        </svg>
      </span>
      <span className="brand-copy">
        <strong>LA ARTESA</strong>
        <small>EMBUTIDOS CON HISTORIA</small>
      </span>
    </Link>
  );
}
