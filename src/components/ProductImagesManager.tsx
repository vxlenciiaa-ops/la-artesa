import { useEffect, useState, type ChangeEvent } from "react";
import { supabase } from "../lib/supabase";

type ProductImage = {
  id: string;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
};

type Props = {
  productId: string;
};

export default function ProductImagesManager({ productId }: Props) {
  const [images, setImages] = useState<ProductImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadImages() {
    setLoading(true);
    setError("");

    const { data, error: queryError } = await supabase
      .from("product_images")
      .select("id, image_url, alt_text, sort_order")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true });

    if (queryError) {
      setError("No se pudieron cargar las fotografías: " + queryError.message);
    } else {
      setImages(data ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadImages();
  }, [productId]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (files.length === 0) return;

    setError("");
    setSuccess("");
    setUploading(true);

    try {
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`La imagen ${file.name} supera los 5 MB.`);
        }

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          throw new Error(`El archivo ${file.name} no es JPG, PNG o WebP.`);
        }

        const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "-");
        const path = `${productId}/${crypto.randomUUID()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(path, file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        const { data: publicData } = supabase.storage
          .from("product-images")
          .getPublicUrl(path);

        const nextOrder = images.length;

        const { error: insertError } = await supabase
          .from("product_images")
          .insert({
            product_id: productId,
            image_url: publicData.publicUrl,
            alt_text: file.name,
            sort_order: nextOrder,
          });

        if (insertError) {
          throw new Error(insertError.message);
        }

        images.push({
          id: crypto.randomUUID(),
          image_url: publicData.publicUrl,
          alt_text: file.name,
          sort_order: nextOrder,
        });
      }

      setSuccess("Fotografías añadidas correctamente.");
      await loadImages();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron subir las fotografías."
      );
      await loadImages();
    } finally {
      setUploading(false);
    }
  }

  async function deleteImage(image: ProductImage) {
    const confirmed = window.confirm(
      "¿Seguro que quieres eliminar esta fotografía de la galería?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase
      .from("product_images")
      .delete()
      .eq("id", image.id);

    if (deleteError) {
      setError("No se pudo eliminar la fotografía: " + deleteError.message);
      return;
    }

    const marker = "/storage/v1/object/public/product-images/";
    const storagePath = image.image_url.split(marker)[1];

    if (storagePath) {
      await supabase.storage.from("product-images").remove([storagePath]);
    }

    setSuccess("Fotografía eliminada.");
    await loadImages();
  }

  async function moveImage(index: number, direction: -1 | 1) {
    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= images.length) return;

    const reordered = [...images];
    [reordered[index], reordered[newIndex]] = [
      reordered[newIndex],
      reordered[index],
    ];

    setImages(reordered);

    const updates = await Promise.all(
      reordered.map((image, position) =>
        supabase
          .from("product_images")
          .update({ sort_order: position })
          .eq("id", image.id)
      )
    );

    const failed = updates.find((result) => result.error);

    if (failed?.error) {
      setError("No se pudo guardar el nuevo orden: " + failed.error.message);
      await loadImages();
      return;
    }

    setSuccess("Orden de fotografías actualizado.");
  }

  return (
    <section className="admin-card">
      <h3>Galería de fotografías</h3>
      <p>Añade imágenes adicionales para que los clientes vean el producto.</p>

      <label className="form-field">
        <span>Añadir fotografías</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleUpload}
          disabled={uploading}
        />
        <small>JPG, PNG o WebP. Máximo 5 MB por imagen.</small>
      </label>

      {uploading && <p>Subiendo fotografías...</p>}
      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}

      {loading ? (
        <p>Cargando fotografías...</p>
      ) : images.length === 0 ? (
        <p>Todavía no hay fotografías adicionales.</p>
      ) : (
        <div className="admin-product-list">
          {images.map((image, index) => (
            <article key={image.id} className="admin-product-row">
              <div>
                <img
                  src={image.image_url}
                  alt={image.alt_text ?? "Fotografía del producto"}
                  width="110"
                  height="110"
                  style={{ objectFit: "cover", borderRadius: "8px" }}
                />
                <p>
                  <strong>
                    {index === 0 ? "Primera foto adicional" : `Fotografía ${index + 2}`}
                  </strong>
                </p>
              </div>

              <div className="detail-purchase">
                <button
                  type="button"
                  className="button"
                  onClick={() => moveImage(index, -1)}
                  disabled={index === 0}
                >
                  ↑
                </button>

                <button
                  type="button"
                  className="button"
                  onClick={() => moveImage(index, 1)}
                  disabled={index === images.length - 1}
                >
                  ↓
                </button>

                <button
                  type="button"
                  className="button"
                  onClick={() => deleteImage(image)}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
