export const recoveryTest = import.meta.env.VITE_RECUPERACION === "1" &&
  import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/,"") === "https://nqjjytqjrwqertoxuypw.supabase.co";
