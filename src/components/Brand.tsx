import { Link } from "react-router-dom";

export default function Brand() {
  return (
    <Link className="brand" to="/" aria-label="La Artesa, inicio">
      <img
        className="brand-logo brand-logo--light"
        src="/logo-la-artesa-claro.webp"
        alt=""
        aria-hidden="true"
      />

      <img
        className="brand-logo brand-logo--dark"
        src="/logo-la-artesa-oscuro.webp"
        alt=""
        aria-hidden="true"
      />
    </Link>
  );
}
