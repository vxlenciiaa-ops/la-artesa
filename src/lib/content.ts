import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export const enabled = import.meta.env.VITE_CONTENIDO === "1";
export const labels = {
  historia: "Historia", equipo: "Equipo", obrador: "Obrador", faq: "Preguntas frecuentes",
  instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok",
};
export type Kind = keyof typeof labels;
export type Entry = {
  id: string; kind: Kind; topic: string; title: string; body: string;
  image_path: string | null; alt: string; position: number; published: boolean;
};
export const bucket = "artesa-content";
export const social = ["instagram", "facebook", "tiktok"] as const;
export function profile(kind: Kind, raw: string) {
  try {
    const url = new URL(raw);
    if (!social.some(k => k === kind) || url.protocol !== "https:" ||
        url.hostname.replace(/^www\./,"") !== kind + ".com" || url.port || url.username || url.password) return "";
    const path = kind === "tiktok" ? /^\/@[\w.]+\/?$/ : /^\/[\w.-]+\/?$/;
    return path.test(url.pathname) ? url.origin + url.pathname : "";
  } catch { return ""; }
}

export function useContent(admin = false) {
  const [rows, setRows] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    async function read() {
      let query = supabase.from("site_content").select("*").order("position").order("id");
      if (!admin) query = query.eq("published",true);
      const result = await query;
      if (!live) return;
      setError(!!result.error);
      setRows(result.error ? [] : result.data as Entry[]);
      setLoading(false);
    }
    void read();
    const refresh = () => { if (!admin) void read(); };
    window.addEventListener("focus",refresh);
    return () => { live=false; window.removeEventListener("focus",refresh); };
  },[admin,revision]);
  return { rows, loading, error, reload: () => setRevision(n => n+1) };
}

export function usePhoto(path?: string | null) {
  const [photo, setPhoto] = useState<{ path: string; url: string }>();
  useEffect(() => {
    if (!path) return;
    let live = true;
    supabase.storage.from(bucket).createSignedUrl(path, 3600).then(({ data }) => {
      if (live && data) setPhoto({ path, url: data.signedUrl });
    });
    return () => { live=false; };
  },[path]);
  return photo && photo.path === path ? photo.url : undefined;
}
