import InventoryFields, { emptyStock, stockPayload, type StockInput } from "../components/InventoryFields";
import { inventoryEnabled, statusOf, type Inventory } from "../lib/inventory";
import { usePageMeta } from "../hooks/usePageMeta";
import { useEffect, useState, type FormEvent } from "react";
import AdminLayout from "../components/AdminLayout";
import { useSearchParams } from "react-router-dom";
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

type NutritionInfo = {
  energy_kcal?: number | null;
  energy_kj?: number | null;
  fat?: number | null;
  saturated_fat?: number | null;
  carbohydrates?: number | null;
  sugars?: number | null;
  protein?: number | null;
  salt?: number | null;
};

type NutritionForm = {
  energy_kcal: string;
  energy_kj: string;
  fat: string;
  saturated_fat: string;
  carbohydrates: string;
  sugars: string;
  protein: string;
  salt: string;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  image_url: string | null;
  description: string | null;
  video_url: string | null;
  ingredients: string | null;
  allergens: string[] | null;
  origin: string | null;
  conservation_instructions: string | null;
  nutritional_info: NutritionInfo | null;
  features: string[] | null;
  category_id: string | null;
  categories: { name: string }[] | null;
  product_variants: ProductVariant[];
};

const PRODUCT_FEATURES = [
  "Sin gluten",
  "Sin lactosa",
  "Sin azúcares añadidos",
  "Alto contenido en proteínas",
  "Elaboración propia",
  "Producto artesanal",
];

const EMPTY_NUTRITION: NutritionForm = {
  energy_kcal: "",
  energy_kj: "",
  fat: "",
  saturated_fat: "",
  carbohydrates: "",
  sugars: "",
  protein: "",
  salt: "",
};

function nutritionToForm(info?: NutritionInfo | null): NutritionForm {
  return {
    energy_kcal: info?.energy_kcal?.toString() ?? "",
    energy_kj: info?.energy_kj?.toString() ?? "",
    fat: info?.fat?.toString() ?? "",
    saturated_fat: info?.saturated_fat?.toString() ?? "",
    carbohydrates: info?.carbohydrates?.toString() ?? "",
    sugars: info?.sugars?.toString() ?? "",
    protein: info?.protein?.toString() ?? "",
    salt: info?.salt?.toString() ?? "",
  };
}

function nutritionToDatabase(form: NutritionForm): NutritionInfo {
  const result: NutritionInfo = {};
  (Object.keys(form) as (keyof NutritionForm)[]).forEach((key) => {
    const value = form[key].trim();
    if (value !== "") result[key] = Number(value);
  });
  return result;
}

function NutritionInputs({
  value,
  onChange,
}: {
  value: NutritionForm;
  onChange: (field: keyof NutritionForm, nextValue: string) => void;
}) {
  const fields: { key: keyof NutritionForm; label: string }[] = [
    { key: "energy_kcal", label: "Energía (kcal)" },
    { key: "energy_kj", label: "Energía (kJ)" },
    { key: "fat", label: "Grasas (g)" },
    { key: "saturated_fat", label: "De las cuales saturadas (g)" },
    { key: "carbohydrates", label: "Hidratos de carbono (g)" },
    { key: "sugars", label: "De los cuales azúcares (g)" },
    { key: "protein", label: "Proteínas (g)" },
    { key: "salt", label: "Sal (g)" },
  ];

  return (
    <div className="admin-card">
      <h3>Información nutricional por 100 g</h3>
      <p>Introduce los valores de la etiqueta o ficha nutricional del producto.</p>
      <div className="admin-login-form">
        {fields.map((field) => (
          <label className="form-field" key={field.key}>
            <span>{field.label}</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={value[field.key]}
              onChange={(event) => onChange(field.key, event.target.value)}
              placeholder="Dejar vacío si no tienes el dato"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

type EditableVariant = {
  id: string | null;
  name: string;
  price: string;
  weight: string;
  stock: StockInput;
  active: boolean;
};

export default function AdminProductsPage() {
  usePageMeta({ title: "Gestión de productos | La Artesa", description: "Área privada para gestionar los productos de La Artesa.", permanentNoindex: true });
  const [stock, setStock] = useState(emptyStock);
  const [inventory, setInventory] = useState(new Map<string, Inventory>());
  const [duplicate, setDuplicate] = useState(false);
  const [alertsOnly, setAlertsOnly] = useState(false);
  function stockState(id: string) {
    const current = inventory.get(id);
    return statusOf(current && { soon: current.soon, available: current.physical - current.reserved });
  }
  function needsAttention(product: Product) {
    return product.active && product.product_variants.some(v => v.active &&
      !["Próximamente", "Disponible"].includes(stockState(v.id)));
  }
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [params, setParams] = useSearchParams();
  const [showForm, setShowForm] = useState(params.has("nuevo"));
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const visibility = params.get("estado") ?? "";
  const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const categoryOf = (product: Product) => categories.find(c => c.id === product.category_id)?.name ?? "Sin categoría";
  const filtered = products.filter(product =>
    (!alertsOnly || needsAttention(product)) &&
    (!categoryFilter || product.category_id === categoryFilter) &&
    (!visibility || product.active === (visibility === "activos")) &&
    normalize([product.name, product.slug, categoryOf(product), ...product.product_variants.map(v => v.name)].join(" ")).includes(normalize(query))
  );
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
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [ingredients, setIngredients] = useState("");
  const [allergens, setAllergens] = useState("");
  const [origin, setOrigin] = useState("");
  const [conservation, setConservation] = useState("");
  const [nutrition, setNutrition] = useState<NutritionForm>(EMPTY_NUTRITION);
  const [features, setFeatures] = useState<string[]>([]);

  const [editName, setEditName] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [editVideoFile, setEditVideoFile] = useState<File | null>(null);
  const [editIngredients, setEditIngredients] = useState("");
  const [editAllergens, setEditAllergens] = useState("");
  const [editOrigin, setEditOrigin] = useState("");
  const [editConservation, setEditConservation] = useState("");
  const [editNutrition, setEditNutrition] = useState<NutritionForm>(EMPTY_NUTRITION);
  const [editFeatures, setEditFeatures] = useState<string[]>([]);
  const [editVariants, setEditVariants] = useState<EditableVariant[]>([]);

  async function loadData() {
    setLoading(true);
    setError("");

    const [productsResult, categoriesResult, stockResult] = await Promise.all([
      supabase
        .from("products")
        .select(`
          id,
          name,
          slug,
          active,
          image_url,
          description,
          video_url,
          ingredients,
          allergens,
          origin,
          conservation_instructions,
          nutritional_info,
          features,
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
      inventoryEnabled ? supabase.rpc("artesa_inventory") : null,
    ]);

    if (stockResult?.error) {
      setError("No se pudo leer el inventario. Revisa la conexión y los permisos antes de editar.");
      setProducts([]);
      setCategories([]);
    } else if (productsResult.error || categoriesResult.error) {
      setError(
        productsResult.error?.message ??
          categoriesResult.error?.message ??
          "No se pudieron cargar los datos."
      );
    } else {
      setInventory(new Map(((stockResult?.data ?? []) as Inventory[]).map(row => [row.variant_id, row])));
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

  async function uploadVideo(file: File) {
    const maxSize = 50 * 1024 * 1024;

    if (file.size > maxSize) {
      throw new Error("El vídeo no puede superar los 50 MB.");
    }

    if (file.type !== "video/mp4" && !file.name.toLowerCase().endsWith(".mp4")) {
      throw new Error("Solo se permiten vídeos MP4.");
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, "-");
    const path = `${crypto.randomUUID()}-${safeFileName}`;

    const { error } = await supabase.storage
      .from("product-videos")
      .upload(path, file, {
        cacheControl: "3600",
        contentType: "video/mp4",
        upsert: false,
      });

    if (error) {
      throw new Error(error.message);
    }

    const { data } = supabase.storage
      .from("product-videos")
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

    if (!editingCategoryId || !window.confirm(`¿Guardar los cambios en la categoría «${editCategoryName}» y actualizar su URL interna?`)) return;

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
    if (!window.confirm(`¿${category.active ? "Desactivar" : "Activar"} «${category.name}» en la tienda?`)) return;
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

  function validateProduct(title: string, values: NutritionForm, formats: EditableVariant[]) {
    if (!createSlug(title)) throw new Error("Introduce un nombre de producto válido.");
    if (!formats.length || new Set(formats.map(f => normalize(f.name))).size !== formats.length)
      throw new Error("Añade al menos un formato y evita nombres repetidos.");
    for (const f of formats) {
      if (!f.name.trim() || !(Number(f.price) > 0) || (f.weight && (!Number.isInteger(+f.weight) || +f.weight <= 0)))
        throw new Error("Comprueba los nombres, precios y pesos de los formatos.");
      if (inventoryEnabled && (!f.stock.units || !Number.isInteger(+f.stock.units) || +f.stock.units < 0))
        throw new Error("Introduce unidades enteras para cada formato.");
    }
    for (const [key, value] of Object.entries(values)) {
      if (value && (!Number.isFinite(+value) || +value < 0 || (!key.startsWith("energy") && +value > 100)))
        throw new Error("Revisa los valores nutricionales por 100 g.");
    }
    if ((values.fat && +values.saturated_fat > +values.fat) ||
        (values.carbohydrates && +values.sugars > +values.carbohydrates))
      throw new Error("Revisa las grasas saturadas y los azúcares respecto a sus totales.");
  }

  async function saveInventory(key: string | null, info: object, formats: EditableVariant[]) {
    const { error } = await supabase.rpc("artesa_save_product", {
      product_key: key, info,
      formats: formats.map(v => ({
        id: v.id, name: v.name.trim(), price: +v.price,
        approx_weight_grams: v.weight ? +v.weight : null, active: v.active,
        ...stockPayload(v.stock, v.id ? inventory.get(v.id) : undefined),
      })),
    });
    if (error) throw new Error(error.code === "23505" ? "Ya existe esa referencia. Elige otro nombre." : error.message);
  }

  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const first = { id: null, name: variantName, price, weight, active: true, stock };
      validateProduct(name, nutrition, [first]);
      let imageUrl: string | null = null;
      let videoUrl: string | null = null;

      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }

      if (videoFile) {
        videoUrl = await uploadVideo(videoFile);
      }

      const info = {
          name: name.trim(),
          slug: createSlug(name),
          category_id: categoryId,
          description: description.trim() || null,
          ingredients: ingredients.trim() || null,
          allergens: allergens.split(",").map((item) => item.trim()).filter(Boolean),
          origin: origin.trim() || null,
          conservation_instructions: conservation.trim() || null,
          nutritional_info: nutritionToDatabase(nutrition),
          features,
          image_url: imageUrl,
          video_url: videoUrl,
          active: true,
        };
      if (inventoryEnabled) {
        await saveInventory(null, info, [first]);
      } else {
        const { data: product, error: productError } = await supabase.from("products").insert(info)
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

      }
      setStock(emptyStock);
      setSuccess("Producto creado correctamente.");
      setName("");
      setCategoryId("");
      setDescription("");
      setIngredients("");
      setAllergens("");
      setOrigin("");
      setConservation("");
      setNutrition(EMPTY_NUTRITION);
      setFeatures([]);
      setVariantName("");
      setPrice("");
      setWeight("");
      setImageFile(null);
      setVideoFile(null);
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

  function startEditing(product: Product, copy = false) {
    if ((editingProductId || showForm) && !window.confirm("¿Salir del formulario actual para editar este producto?")) return;
    setShowForm(false);
    setEditingProductId(product.id);
    setDuplicate(copy);
    setEditName(copy ? "" : product.name);
    setEditCategoryId(product.category_id ?? "");
    setEditDescription(product.description ?? "");
    setEditIngredients(product.ingredients ?? "");
    setEditAllergens((product.allergens ?? []).join(", "));
    setEditOrigin(product.origin ?? "");
    setEditConservation(product.conservation_instructions ?? "");
    setEditNutrition(nutritionToForm(product.nutritional_info));
    setEditFeatures(product.features ?? []);
    setEditImageFile(null);
    setEditVideoFile(null);

    setEditVariants(
      product.product_variants.map((variant) => ({
        id: copy ? null : variant.id,
        stock: copy ? { ...emptyStock, units: "0" } : {
          units: inventory.get(variant.id)?.physical.toString() ?? "",
          soon: inventory.get(variant.id)?.soon ?? false, reason: "",
        },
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
    setDuplicate(false);
    setEditImageFile(null);
    setEditVideoFile(null);
    setEditIngredients("");
    setEditAllergens("");
    setEditOrigin("");
    setEditConservation("");
    setEditNutrition(EMPTY_NUTRITION);
    setEditFeatures([]);
    setEditVariants([]);
  }

  function updateVariant(
    index: number,
    field: keyof EditableVariant,
    value: string | boolean | StockInput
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
        stock: emptyStock,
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

    if (!editingProductId || !window.confirm(`¿Guardar los cambios en «${editName}», incluidos formatos y precios?`)) return;

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      validateProduct(editName, editNutrition, editVariants);
      let imageUrl: string | undefined;
      let videoUrl: string | undefined;

      if (editImageFile) {
        imageUrl = await uploadImage(editImageFile);
      }

      if (editVideoFile) {
        videoUrl = await uploadVideo(editVideoFile);
      }

      const updateData: {
        name: string;
        slug: string;
        category_id: string;
        description: string | null;
        ingredients: string | null;
        allergens: string[];
        origin: string | null;
        conservation_instructions: string | null;
        nutritional_info: NutritionInfo;
        features: string[];
        image_url?: string;
        video_url?: string;
      } = {
        name: editName.trim(),
        slug: createSlug(editName),
        category_id: editCategoryId,
        description: editDescription.trim() || null,
        ingredients: editIngredients.trim() || null,
        allergens: editAllergens.split(",").map((item) => item.trim()).filter(Boolean),
        origin: editOrigin.trim() || null,
        conservation_instructions: editConservation.trim() || null,
        nutritional_info: nutritionToDatabase(editNutrition),
        features: editFeatures,
      };

      if (imageUrl) {
        updateData.image_url = imageUrl;
      }

      if (videoUrl) {
        updateData.video_url = videoUrl;
      }

      if (inventoryEnabled) {
        await saveInventory(duplicate ? null : editingProductId, duplicate ? { ...updateData, active: false } : updateData, editVariants);
      } else {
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

      }
      setSuccess(duplicate ? "Copia desactivada. Revisa sus datos antes de activarla." : "Producto actualizado correctamente.");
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
    if (!window.confirm(`¿${product.active ? "Desactivar" : "Activar"} «${product.name}» en la tienda?`)) return;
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
    <AdminLayout title="Productos">

      {success && <p role="status">{success}</p>}
      {error && <p role="alert">{error}</p>}

      <details className="admin-card bo-categories">
        <summary>Gestionar categorías ({categories.length})</summary>
        <div className="section-heading">
          <div>
            <h2>Categorías</h2>
            {!loading && !error && <p>{categories.length} {categories.length === 1 ? "categoría registrada" : "categorías registradas"}</p>}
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
        ) : error && !categories.length ? null : categories.length === 0 ? (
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
                      <span className="bo-tag" data-active={category.active}>{category.active ? "Activa" : "Inactiva"}</span>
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
      </details>

      <section className="admin-card">
        <div className="section-heading">
          <div>
            <h2>Catálogo</h2>
            {!loading && !error && <p aria-live="polite">
              {filtered.length !== products.length && `${filtered.length} de `}
              {products.length} {products.length === 1 ? "producto registrado" : "productos registrados"}
            </p>}
          </div>

          <button
            className="button button-dark"
            onClick={() => {
              if (editingProductId && !window.confirm("¿Descartar la edición y crear un producto?")) return;
              if (params.has("nuevo")) setParams({}, { replace: true });
              setShowForm(!showForm);
              cancelEditing();
            }}
            disabled={categories.filter((item) => item.active).length === 0}
          >
            {showForm ? "Cancelar" : "+ Nuevo producto"}
          </button>
        </div>

        {categories.filter((item) => item.active).length === 0 && (
          !loading && !error && <p>Abre «Gestionar categorías» y crea o activa una categoría primero.</p>
        )}

        {showForm && categories.some(item => item.active) && (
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
              <span>Ingredientes</span>
              <textarea
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                placeholder="Ingredientes según el etiquetado del producto"
              />
            </label>

            <label className="form-field">
              <span>Alérgenos</span>
              <input
                value={allergens}
                onChange={(e) => setAllergens(e.target.value)}
                placeholder="Separados por comas. Ej. leche, soja"
              />
            </label>

            <label className="form-field">
              <span>Origen / procedencia (opcional)</span>
              <input
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
              />
            </label>

            <label className="form-field">
              <span>Conservación</span>
              <textarea
                value={conservation}
                onChange={(e) => setConservation(e.target.value)}
                placeholder="Indicaciones del etiquetado"
              />
            </label>

            <NutritionInputs
              value={nutrition}
              onChange={(field, nextValue) =>
                setNutrition((current) => ({ ...current, [field]: nextValue }))
              }
            />

            <div className="admin-card">
              <h3>Características del producto</h3>
              <p>Marca únicamente las características que estén verificadas para este producto.</p>
              {PRODUCT_FEATURES.map((feature) => (
                <label key={feature} style={{ display: "block", margin: "8px 0" }}>
                  <input
                    type="checkbox"
                    checked={features.includes(feature)}
                    onChange={(event) =>
                      setFeatures((current) =>
                        event.target.checked
                          ? [...current, feature]
                          : current.filter((item) => item !== feature)
                      )
                    }
                  />{" "}
                  {feature}
                </label>
              ))}
            </div>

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

            <label className="form-field">
              <span>Vídeo del producto (opcional)</span>
              <input
                type="file"
                accept="video/mp4,.mp4"
                onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
              />
              <small>Formato MP4. Máximo 50 MB.</small>
              {videoFile && <small>Seleccionado: {videoFile.name}</small>}
            </label>

            <h3>Primer formato y precio</h3>
            {inventoryEnabled && <InventoryFields value={stock} onChange={setStock} />}

            <label className="form-field">
              <span>Nombre del formato</span>
              <input
                value={variantName}
                onChange={(e) => setVariantName(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Precio por pieza (€)</span>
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

        {inventoryEnabled && !loading && <div className="bo-alerts">
          <label><input type="checkbox" checked={alertsOnly} onChange={e => setAlertsOnly(e.target.checked)} /> Solo alertas de inventario ({products.filter(needsAttention).length})</label>
          <small>Referencias activas sin recuento o con 10 unidades disponibles o menos en algún formato.</small>
        </div>}
        <div className="orders-filters">
          <input type="search" aria-label="Buscar producto" placeholder="Producto, categoría o formato" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Categoría" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
            <option value="">Todas las categorías</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select aria-label="Visibilidad" value={visibility} onChange={e => setParams(e.target.value ? { estado: e.target.value } : {}, { replace: true })}>
            <option value="">Todos los productos</option>
            <option value="activos">Activos</option>
            <option value="inactivos">Desactivados</option>
          </select>
          {(query || categoryFilter || visibility) && <button className="button" onClick={() => { setQuery(""); setCategoryFilter(""); setParams({}, { replace: true }); }}>Ver todos</button>}
        </div>
        {loading ? (
          <p>Cargando productos...</p>
        ) : error && !products.length ? null : products.length === 0 ? (
          <p>Todavía no hay productos registrados.</p>
        ) : !filtered.length ? <p>No hay productos con esos filtros.</p> : (
          <div className="admin-product-list">
            {filtered.map((product) => (
              <article key={product.id} className="admin-product-row">
                {editingProductId === product.id ? (
                  <form
                    onSubmit={handleUpdateProduct}
                    className="admin-login-form"
                  >
                    <h3>{duplicate ? "Duplicar como referencia desactivada" : "Editar producto"}</h3>
                    {duplicate && <p>Asigna otro nombre. Revisa los datos alimentarios y precios. Las fotos y los vídeos no se copian.</p>}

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
                      <span>Ingredientes</span>
                      <textarea
                        value={editIngredients}
                        onChange={(e) => setEditIngredients(e.target.value)}
                        placeholder="Ingredientes según el etiquetado del producto"
                      />
                    </label>

                    <label className="form-field">
                      <span>Alérgenos</span>
                      <input
                        value={editAllergens}
                        onChange={(e) => setEditAllergens(e.target.value)}
                        placeholder="Separados por comas. Ej. leche, soja"
                      />
                    </label>

                    <label className="form-field">
                      <span>Origen / procedencia (opcional)</span>
                      <input
                        value={editOrigin}
                        onChange={(e) => setEditOrigin(e.target.value)}
                      />
                    </label>

                    <label className="form-field">
                      <span>Conservación</span>
                      <textarea
                        value={editConservation}
                        onChange={(e) => setEditConservation(e.target.value)}
                        placeholder="Indicaciones del etiquetado"
                      />
                    </label>

                    <NutritionInputs
                      value={editNutrition}
                      onChange={(field, nextValue) =>
                        setEditNutrition((current) => ({ ...current, [field]: nextValue }))
                      }
                    />

                    <div className="admin-card">
                      <h3>Características del producto</h3>
                      <p>Marca únicamente las características que estén verificadas para este producto.</p>
                      {PRODUCT_FEATURES.map((feature) => (
                        <label key={feature} style={{ display: "block", margin: "8px 0" }}>
                          <input
                            type="checkbox"
                            checked={editFeatures.includes(feature)}
                            onChange={(event) =>
                              setEditFeatures((current) =>
                                event.target.checked
                                  ? [...current, feature]
                                  : current.filter((item) => item !== feature)
                              )
                            }
                          />{" "}
                          {feature}
                        </label>
                      ))}
                    </div>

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
                        {duplicate ? "Añade una foto propia si ya la tienes." : "Si no seleccionas otra, se conserva la fotografía actual."}
                      </small>
                      {editImageFile && (
                        <small>Nueva imagen: {editImageFile.name}</small>
                      )}
                    </label>

                    <label className="form-field">
                      <span>Vídeo del producto (opcional)</span>
                      {!duplicate && product.video_url && (
                        <video
                          src={product.video_url}
                          controls
                          preload="metadata"
                          style={{ display: "block", width: "100%", maxWidth: "420px", borderRadius: "8px", marginBottom: "10px" }}
                        />
                      )}
                      <input
                        type="file"
                        accept="video/mp4,.mp4"
                        onChange={(e) =>
                          setEditVideoFile(e.target.files?.[0] ?? null)
                        }
                      />
                      <small>
                        MP4, máximo 50 MB.
                      </small>
                      {editVideoFile && (
                        <small>Nuevo vídeo: {editVideoFile.name}</small>
                      )}
                    </label>

                    {!duplicate && <ProductImagesManager productId={product.id} />}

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
                          <span>Precio por pieza (€)</span>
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

                        {inventoryEnabled && <InventoryFields value={variant.stock}
                          original={variant.id ? inventory.get(variant.id) : undefined}
                          onChange={value => updateVariant(index, "stock", value)} />}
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
                        {saving ? "Guardando..." : duplicate ? "Guardar copia desactivada" : "Guardar cambios"}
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
                    <div className="bo-product">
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
                      <p>{categoryOf(product)}</p>

                      {product.product_variants
                        .filter((variant) => variant.active)
                        .map((variant) => (
                          <small key={variant.id}>
                            {variant.name} · {formatPrice(variant.price)}
                            {inventoryEnabled && ` · ${stockState(variant.id)}`}
                            {inventoryEnabled && inventory.has(variant.id) && ` · ${inventory.get(variant.id)?.physical} físicas · ${inventory.get(variant.id)?.reserved} reservadas`}
                          </small>
                        ))}

                      <span className="bo-tag" data-active={product.active}>{product.active ? "Publicado" : "Desactivado"}</span>
                    </div>

                    <div>
                      <button
                        className="button"
                        onClick={() => startEditing(product)}
                      >
                        Editar
                      </button>
                      {inventoryEnabled && <button className="button" onClick={() => startEditing(product, true)}>Duplicar</button>}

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
    </AdminLayout>
  );
}