import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { formatPrice } from "../data/products";
import ProductImagesManager from "../components/ProductImagesManager";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  active: boolean;
};

type ProductVariant = {
  id: string;
  name: string;
  price: number;
  approx_weight_grams: number | null;
  active: boolean;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  image_url: string | null;
  description: string | null;
  category_id: string | null;
  categories: { name: string }[] | null;
  product_variants: ProductVariant[];
};

type EditableVariant = {
  id: string | null;
  name: string;
  price: string;
  weight: string;
  active: boolean;
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);

  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [editCategoryName, setEditCategoryName] = useState("");
  const [editCategoryDescription, setEditCategoryDescription] = useState("");

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [variantName, setVariantName] = useState("");
  const [price, setPrice] = useState("");
  const [weight, setWeight] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [editName, setEditName] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [editVariants, setEditVariants] = useState<EditableVariant[]>([]);

  async function loadData() {
    setLoading(true);
    setError("");

    const [productsResult, categoriesResult] = await Promise.all([
      supabase
        .from("products")
        .select(`
          id,
          name,
          slug,
          active,
          image_url,
          description,
          category_id,
          categories ( name ),
          product_variants (
            id,
            name,
            price,
            approx_weight_grams,
            active
          )
        `)
        .order("created_at", { ascending: false }),

      supabase
        .from("categories")
        .select("id, name, slug, description, active")
        .order("sort_order", { ascending: true }),
    ]);

    if (productsResult.error || categoriesResult.error) {
      setError(
        productsResult.error?.message ??
          categoriesResult.error?.message ??
          "No se pudieron cargar los datos."
      );
    } else {
      setProducts((productsResult.data ?? []) as Product[]);
      setCategories(categoriesResult.data ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function createSlug(value: string) {
    return value
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function uploadImage(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("La imagen no puede superar los 5 MB.");
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error("Solo se permiten imágenes JPG, PNG o WebP.");
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, "-");
    const path = `${crypto.randomUUID()}-${safeFileName}`;

    const { error } = await supabase.storage
      .from("product-images")
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      throw new Error(error.message);
    }

    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(path);

    return data.publicUrl;
  }

  async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const cleanName = categoryName.trim();
    const slug = createSlug(cleanName);

    if (!slug) {
      setError("Introduce un nombre válido para la categoría.");
      return;
    }

    const { error } = await supabase.from("categories").insert({
      name: cleanName,
      slug,
      description: categoryDescription.trim() || null,
      active: true,
    });

    if (error) {
      setError("No se pudo crear la categoría: " + error.message);
      return;
    }

    setCategoryName("");
    setCategoryDescription("");
    setShowCategoryForm(false);
    setSuccess("Categoría creada correctamente.");
    await loadData();
  }

  function startEditingCategory(category: Category) {
    setEditingCategoryId(category.id);
    setEditCategoryName(category.name);
    setEditCategoryDescription(category.description ?? "");
    setError("");
    setSuccess("");
  }

  function cancelEditingCategory() {
    setEditingCategoryId(null);
    setEditCategoryName("");
    setEditCategoryDescription("");
  }

  async function handleUpdateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingCategoryId) return;

    const cleanName = editCategoryName.trim();
    const slug = createSlug(cleanName);

    if (!slug) {
      setError("Introduce un nombre válido para la categoría.");
      return;
    }

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const { error } = await supabase
        .from("categories")
        .update({
          name: cleanName,
          slug,
          description: editCategoryDescription.trim() || null,
        })
        .eq("id", editingCategoryId);

      if (error) {
        throw new Error(error.message);
      }

      setSuccess("Categoría actualizada correctamente.");
      cancelEditingCategory();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? "No se pudo actualizar la categoría: " + err.message
          : "Error al actualizar la categoría."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleCategory(category: Category) {
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("categories")
      .update({ active: !category.active })
      .eq("id", category.id);

    if (error) {
      setError("No se pudo actualizar la categoría: " + error.message);
      return;
    }

    setSuccess("Categoría actualizada.");
    await loadData();
  }

  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      let imageUrl: string | null = null;

      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }

      const { data: product, error: productError } = await supabase
        .from("products")
        .insert({
          name: name.trim(),
          slug: createSlug(name),
          category_id: categoryId,
          description: description.trim() || null,
          image_url: imageUrl,
          active: true,
        })
        .select("id")
        .single();

      if (productError || !product) {
        throw new Error(
          productError?.message ?? "No se pudo crear el producto."
        );
      }

      const { error: variantError } = await supabase
        .from("product_variants")
        .insert({
          product_id: product.id,
          name: variantName.trim(),
          price: Number(price),
          approx_weight_grams: weight ? Number(weight) : null,
          active: true,
        });

      if (variantError) {
        await supabase.from("products").delete().eq("id", product.id);
        throw new Error("No se pudo crear el formato: " + variantError.message);
      }

      setSuccess("Producto creado correctamente.");
      setName("");
      setCategoryId("");
      setDescription("");
      setVariantName("");
      setPrice("");
      setWeight("");
      setImageFile(null);
      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al crear el producto."
      );
    } finally {
      setSaving(false);
    }
  }

  function startEditing(product: Product) {
    setEditingProductId(product.id);
    setEditName(product.name);
    setEditCategoryId(product.category_id ?? "");
    setEditDescription(product.description ?? "");
    setEditImageFile(null);

    setEditVariants(
      product.product_variants.map((variant) => ({
        id: variant.id,
        name: variant.name,
        price: String(variant.price),
        weight: variant.approx_weight_grams?.toString() ?? "",
        active: variant.active,
      }))
    );

    setError("");
    setSuccess("");
  }

  function cancelEditing() {
    setEditingProductId(null);
    setEditImageFile(null);
    setEditVariants([]);
  }

  function updateVariant(
    index: number,
    field: keyof EditableVariant,
    value: string | boolean
  ) {
    setEditVariants((current) =>
      current.map((variant, i) =>
        i === index ? { ...variant, [field]: value } : variant
      )
    );
  }

  function addVariant() {
    setEditVariants((current) => [
      ...current,
      {
        id: null,
        name: "",
        price: "",
        weight: "",
        active: true,
      },
    ]);
  }

  function removeNewVariant(index: number) {
    setEditVariants((current) =>
      current.filter((_, i) => i !== index)
    );
  }

  async function handleUpdateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingProductId) return;

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      let imageUrl: string | undefined;

      if (editImageFile) {
        imageUrl = await uploadImage(editImageFile);
      }

      const updateData: {
        name: string;
        slug: string;
        category_id: string;
        description: string | null;
        image_url?: string;
      } = {
        name: editName.trim(),
        slug: createSlug(editName),
        category_id: editCategoryId,
        description: editDescription.trim() || null,
      };

      if (imageUrl) {
        updateData.image_url = imageUrl;
      }

      const { error: productError } = await supabase
        .from("products")
        .update(updateData)
        .eq("id", editingProductId);

      if (productError) {
        throw new Error(
          "No se pudo actualizar el producto: " + productError.message
        );
      }

      for (const variant of editVariants) {
        if (!variant.name.trim()) {
          throw new Error("Todos los formatos deben tener un nombre.");
        }

        const numericPrice = Number(variant.price);
        const numericWeight = variant.weight ? Number(variant.weight) : null;

        if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
          throw new Error("Comprueba que todos los precios sean mayores que cero.");
        }

        if (
          numericWeight !== null &&
          (!Number.isFinite(numericWeight) || numericWeight <= 0)
        ) {
          throw new Error("Los pesos deben ser mayores que cero.");
        }

        const variantData = {
          name: variant.name.trim(),
          price: numericPrice,
          approx_weight_grams: numericWeight,
          active: variant.active,
        };

        if (variant.id) {
          const { error: variantError } = await supabase
            .from("product_variants")
            .update(variantData)
            .eq("id", variant.id);

          if (variantError) {
            throw new Error(
              "Error al actualizar un formato: " + variantError.message
            );
          }
        } else {
          const { error: variantError } = await supabase
            .from("product_variants")
            .insert({
              ...variantData,
              product_id: editingProductId,
            });

          if (variantError) {
            throw new Error(
              "Error al añadir un formato: " + variantError.message
            );
          }
        }
      }

      setSuccess("Producto actualizado correctamente.");
      cancelEditing();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al actualizar el producto."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleProduct(product: Product) {
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("products")
      .update({ active: !product.active })
      .eq("id", product.id);

    if (error) {
      setError("No se pudo actualizar el producto: " + error.message);
      return;
    }

    setSuccess("Producto actualizado.");
    await loadData();
  }

  return (
    <main className="admin-panel">
      <header className="admin-header">
        <div>
          <span className="eyebrow">LA ARTESA · ADMINISTRACIÓN</span>
          <h1>Productos</h1>
          <p>Gestiona las categorías y los embutidos de tu tienda.</p>
        </div>

        <Link className="button button-dark" to="/admin/panel">
          Volver al panel
        </Link>
      </header>

      {success && <p role="status">{success}</p>}
      {error && <p role="alert">{error}</p>}

      <section className="admin-card">
        <div className="section-heading">
          <div>
            <h2>Categorías</h2>
            <p>{categories.length} categorías registradas</p>
          </div>

          <button
            className="button button-dark"
            onClick={() => setShowCategoryForm(!showCategoryForm)}
          >
            {showCategoryForm ? "Cancelar" : "+ Nueva categoría"}
          </button>
        </div>

        {showCategoryForm && (
          <form onSubmit={handleCreateCategory} className="admin-login-form">
            <h3>Nueva categoría</h3>

            <label className="form-field">
              <span>Nombre</span>
              <input
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Ej. Chorizos"
                required
              />
            </label>

            <label className="form-field">
              <span>Descripción (opcional)</span>
              <textarea
                value={categoryDescription}
                onChange={(e) => setCategoryDescription(e.target.value)}
              />
            </label>

            <button className="button button-dark" type="submit">
              Crear categoría
            </button>
          </form>
        )}

        {loading ? (
          <p>Cargando categorías...</p>
        ) : categories.length === 0 ? (
          <p>Todavía no hay categorías. Crea la primera.</p>
        ) : (
          <div className="admin-product-list">
            {categories.map((category) => (
              <article key={category.id} className="admin-product-row">
                {editingCategoryId === category.id ? (
                  <form
                    onSubmit={handleUpdateCategory}
                    className="admin-login-form"
                  >
                    <h3>Editar categoría</h3>

                    <label className="form-field">
                      <span>Nombre</span>
                      <input
                        value={editCategoryName}
                        onChange={(e) => setEditCategoryName(e.target.value)}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Descripción</span>
                      <textarea
                        value={editCategoryDescription}
                        onChange={(e) =>
                          setEditCategoryDescription(e.target.value)
                        }
                      />
                    </label>

                    <div className="detail-purchase">
                      <button
                        className="button button-dark"
                        type="submit"
                        disabled={saving}
                      >
                        {saving ? "Guardando..." : "Guardar categoría"}
                      </button>

                      <button
                        className="button"
                        type="button"
                        onClick={cancelEditingCategory}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div>
                      <strong>{category.name}</strong>
                      <p>{category.description || "Sin descripción"}</p>
                      <small>URL interna: {category.slug}</small>
                      <p>{category.active ? "Activa" : "Inactiva"}</p>
                    </div>

                    <div>
                      <button
                        className="button"
                        onClick={() => startEditingCategory(category)}
                      >
                        Editar
                      </button>

                      <button
                        className="button"
                        onClick={() => handleToggleCategory(category)}
                      >
                        {category.active ? "Desactivar" : "Activar"}
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-card">
        <div className="section-heading">
          <div>
            <h2>Catálogo</h2>
            <p>{products.length} productos registrados</p>
          </div>

          <button
            className="button button-dark"
            onClick={() => {
              setShowForm(!showForm);
              cancelEditing();
            }}
            disabled={categories.filter((item) => item.active).length === 0}
          >
            {showForm ? "Cancelar" : "+ Nuevo producto"}
          </button>
        </div>

        {categories.filter((item) => item.active).length === 0 && (
          <p>Primero debes crear una categoría activa.</p>
        )}

        {showForm && (
          <form onSubmit={handleCreateProduct} className="admin-login-form">
            <h2>Nuevo producto</h2>

            <label className="form-field">
              <span>Nombre del embutido</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Categoría</span>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
              >
                <option value="">Selecciona una categoría</option>
                {categories
                  .filter((category) => category.active)
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </select>
            </label>

            <label className="form-field">
              <span>Descripción</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <label className="form-field">
              <span>Fotografía del producto</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
              <small>JPG, PNG o WebP. Máximo 5 MB.</small>
              {imageFile && <small>Seleccionada: {imageFile.name}</small>}
            </label>

            <h3>Primer formato y precio</h3>

            <label className="form-field">
              <span>Nombre del formato</span>
              <input
                value={variantName}
                onChange={(e) => setVariantName(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Precio (€)</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Peso aproximado en gramos</span>
              <input
                type="number"
                min="1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </label>

            <button
              className="button button-dark"
              type="submit"
              disabled={saving}
            >
              {saving ? "Guardando producto..." : "Guardar producto"}
            </button>
          </form>
        )}

        {loading ? (
          <p>Cargando productos...</p>
        ) : products.length === 0 ? (
          <p>Todavía no hay productos registrados.</p>
        ) : (
          <div className="admin-product-list">
            {products.map((product) => (
              <article key={product.id} className="admin-product-row">
                {editingProductId === product.id ? (
                  <form
                    onSubmit={handleUpdateProduct}
                    className="admin-login-form"
                  >
                    <h3>Editar producto</h3>

                    <label className="form-field">
                      <span>Nombre</span>
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Categoría</span>
                      <select
                        value={editCategoryId}
                        onChange={(e) => setEditCategoryId(e.target.value)}
                        required
                      >
                        <option value="">Selecciona una categoría</option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="form-field">
                      <span>Descripción</span>
                      <textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                      />
                    </label>

                    <label className="form-field">
                      <span>Cambiar fotografía (opcional)</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) =>
                          setEditImageFile(e.target.files?.[0] ?? null)
                        }
                      />
                      <small>
                        Si no seleccionas otra, se conserva la fotografía actual.
                      </small>
                      {editImageFile && (
                        <small>Nueva imagen: {editImageFile.name}</small>
                      )}
                    </label>

                    <ProductImagesManager productId={product.id} />

                    <h3>Formatos y precios</h3>

                    {editVariants.map((variant, index) => (
                      <div
                        key={variant.id ?? `new-${index}`}
                        className="admin-card"
                      >
                        <label className="form-field">
                          <span>Nombre del formato</span>
                          <input
                            value={variant.name}
                            onChange={(e) =>
                              updateVariant(index, "name", e.target.value)
                            }
                            required
                          />
                        </label>

                        <label className="form-field">
                          <span>Precio (€)</span>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={variant.price}
                            onChange={(e) =>
                              updateVariant(index, "price", e.target.value)
                            }
                            required
                          />
                        </label>

                        <label className="form-field">
                          <span>Peso aproximado (gramos)</span>
                          <input
                            type="number"
                            min="1"
                            value={variant.weight}
                            onChange={(e) =>
                              updateVariant(index, "weight", e.target.value)
                            }
                          />
                        </label>

                        <label>
                          <input
                            type="checkbox"
                            checked={variant.active}
                            onChange={(e) =>
                              updateVariant(index, "active", e.target.checked)
                            }
                          />{" "}
                          Formato activo
                        </label>

                        {!variant.id && (
                          <button
                            type="button"
                            className="button"
                            onClick={() => removeNewVariant(index)}
                          >
                            Quitar formato nuevo
                          </button>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      className="button"
                      onClick={addVariant}
                    >
                      + Añadir otro formato
                    </button>

                    <div className="detail-purchase">
                      <button
                        className="button button-dark"
                        type="submit"
                        disabled={saving}
                      >
                        {saving ? "Guardando..." : "Guardar cambios"}
                      </button>

                      <button
                        type="button"
                        className="button"
                        onClick={cancelEditing}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div>
                      {product.image_url && (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          width="80"
                          height="80"
                          style={{
                            objectFit: "cover",
                            borderRadius: "8px",
                          }}
                        />
                      )}

                      <strong>{product.name}</strong>
                      <p>{product.categories?.[0]?.name ?? "Sin categoría"}</p>

                      {product.product_variants
                        .filter((variant) => variant.active)
                        .map((variant) => (
                          <small key={variant.id}>
                            {variant.name} · {formatPrice(variant.price)}
                          </small>
                        ))}

                      <p>{product.active ? "Publicado" : "Desactivado"}</p>
                    </div>

                    <div>
                      <button
                        className="button"
                        onClick={() => startEditing(product)}
                      >
                        Editar
                      </button>

                      <button
                        className="button"
                        onClick={() => handleToggleProduct(product)}
                      >
                        {product.active ? "Desactivar" : "Activar"}
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
