import { usePageMeta } from "../hooks/usePageMeta";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

export default function AdminLoginPage() {
  usePageMeta({ title: "Acceso de administración | La Artesa", description: "Acceso privado al área de administración de La Artesa.", permanentNoindex: true });
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const { data, error: loginError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (loginError || !data.user) {
      setError("Correo o contraseña incorrectos.");
      setLoading(false);
      return;
    }

    const { data: staff, error: staffError } = await supabase
      .from("staff_members")
      .select("role, active")
      .eq("profile_id", data.user.id)
      .maybeSingle();

    if (staffError || !staff || !staff.active || staff.role !== "admin") {
      await supabase.auth.signOut();
      setError("No tienes permisos para acceder al panel.");
      setLoading(false);
      return;
    }

    navigate("/admin/panel");
  }

  return (
    <main className="bo-login">
      <section>
      <img src="/logo-la-artesa-oscuro.webp" alt="La Artesa" />
      <span className="eyebrow">LA ARTESA · ADMINISTRACIÓN</span>
      <h1>Acceso privado</h1>
      <p>Inicia sesión para gestionar la tienda.</p>

      <form onSubmit={handleLogin} className="admin-login-form">
        <label className="form-field">
          <span>Correo electrónico</span>
          <input
            type="email" autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label className="form-field">
          <span>Contraseña</span>
          <input
            type="password" autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>

        {error && <p role="alert">{error}</p>}

        <button
          className="button button-dark"
          type="submit"
          disabled={loading}
        >
          {loading ? "Comprobando..." : "Entrar"}
        </button>
      </form>
      </section>
    </main>
  );
}
