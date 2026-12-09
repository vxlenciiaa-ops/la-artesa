import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

export default function RequireAdmin({
  children,
}: {
  children: ReactNode;
}) {
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function checkAdmin() {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;

      if (!user) {
        if (mounted) setChecking(false);
        return;
      }

      const { data: staff, error } = await supabase
        .from("staff_members")
        .select("role, active")
        .eq("profile_id", user.id)
        .maybeSingle();

      if (!mounted) return;

      if (error || !staff || !staff.active || staff.role !== "admin") {
        await supabase.auth.signOut();
        if (mounted) setChecking(false);
        return;
      }

      setAuthorized(true);
      setChecking(false);
    }

    checkAdmin();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event) => {
        if (event === "SIGNED_OUT" && mounted) {
          setAuthorized(false);
          setChecking(false);
        }
      }
    );

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (checking) {
    return <main className="not-found"><p>Comprobando permisos...</p></main>;
  }

  if (!authorized) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}
