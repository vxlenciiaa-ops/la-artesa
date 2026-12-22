import { useEffect } from "react";

const TEMPORARY_NOINDEX = true;
// Cambiar a false cuando el contenido comercial sea definitivo y retirar también el robots estático de index.html.\nconst TEMPORARY_NOINDEX = true;

type PageMetaOptions = {
  title: string;
  description: string;
  permanentNoindex?: boolean;
};

function setMetaTag(name: string, content: string) {
  let tag = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);

  if (!tag) {
    tag = document.createElement("meta");
    tag.name = name;
    document.head.appendChild(tag);
  }

  tag.content = content;
}

export function usePageMeta({
  title,
  description,
  permanentNoindex = false,
}: PageMetaOptions) {
  useEffect(() => {
    document.title = title;
    setMetaTag("description", description);
    setMetaTag(
      "robots",
      TEMPORARY_NOINDEX || permanentNoindex ? "noindex, nofollow" : "index, follow"
    );
  }, [title, description, permanentNoindex]);
}
