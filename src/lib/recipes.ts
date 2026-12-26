import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { enabled } from "./content";

export const recipesEnabled = enabled && import.meta.env.VITE_RECETAS === "1";
export type Recipe = {
  id: string; title: string; ingredients: string; steps: string;
  prep_minutes: number | null; cook_minutes: number | null;
  image_path: string | null; alt: string; product_ids: string[];
  approved: boolean; published: boolean;
};

export function useRecipes(admin = false, linkOnly = false) {
  const [rows,setRows] = useState<Recipe[]>([]);
  const [loading,setLoading] = useState(recipesEnabled);
  const [error,setError] = useState(false);
  const [revision,setRevision] = useState(0);
  useEffect(() => {
    if (!recipesEnabled) return;
    let current = true;
    async function read() {
      let query = supabase.from("recipes").select(linkOnly ? "id" : "*").order("created_at",{ascending:false});
      if (!admin) query = query.eq("published",true);
      const result = await (linkOnly ? query.limit(1) : query);
      if (!current) return;
      setRows(result.error ? [] : result.data as unknown as Recipe[]);
      setError(!!result.error);
      setLoading(false);
    }
    void read();
    const refresh = () => { if (!admin) void read(); };
    window.addEventListener("focus",refresh);
    return () => { current=false; window.removeEventListener("focus",refresh); };
  },[revision,admin,linkOnly]);
  return { rows,loading,error,reload: () => setRevision(n => n+1) };
}
