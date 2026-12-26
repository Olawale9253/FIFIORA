"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Package, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  AdminCategory,
  AdminCollection,
  AdminImagePayload,
  AdminProduct,
  AdminProductPayload,
  AdminSpecPayload,
  AdminVariantPayload,
  adminCreateProduct,
  adminDeleteProduct,
  adminFetchProduct,
  adminFetchCategories,
  adminFetchCollections,
  adminFetchProducts,
  adminUpdateProduct,
} from "@/services/admin.service";

const INITIAL_IMAGE: AdminImagePayload = { url: "", alt: "", sortOrder: 0 };
const INITIAL_SPEC: AdminSpecPayload = { label: "", value: "", sortOrder: 0 };
const fieldClassName =
  "h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm text-text shadow-sm transition-colors placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10";
const sectionClassName =
  "space-y-4 rounded-2xl border border-border/70 bg-background/60 p-4 sm:p-5";

type ProductStatus = AdminProduct["status"];

const PRODUCT_STATUS_OPTIONS: {
  value: ProductStatus;
  label: string;
  dotClassName: string;
}[] = [
  { value: "PUBLISHED", label: "Published", dotClassName: "bg-emerald-500" },
  { value: "DRAFT", label: "Draft", dotClassName: "bg-amber-500" },
  { value: "ARCHIVED", label: "Archived", dotClassName: "bg-gray-400" },
];

function ProductStatusDropdown({
  value,
  onChange,
}: {
  value: ProductStatus;
  onChange: (value: ProductStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedOption = PRODUCT_STATUS_OPTIONS.find(
    (option) => option.value === value,
  );

  useEffect(() => {
    if (!open) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label="Product status"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => {
              const index =
                event.key === "ArrowDown"
                  ? 0
                  : PRODUCT_STATUS_OPTIONS.length - 1;
              optionRefs.current[index]?.focus();
            });
          }
        }}
        className={`${fieldClassName} flex items-center justify-between text-left`}
      >
        <span className="flex items-center gap-2.5">
          <span
            className={`h-2.5 w-2.5 rounded-full ${selectedOption?.dotClassName}`}
            aria-hidden="true"
          />
          <span>{selectedOption?.label}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-muted transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Product status options"
          className="absolute inset-x-0 top-full z-30 mt-2 space-y-1 rounded-2xl border border-border bg-white p-1.5 shadow-[0_12px_30px_rgba(109,23,61,0.16)]"
        >
          {PRODUCT_STATUS_OPTIONS.map((option, index) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value}
                ref={(element) => {
                  optionRefs.current[index] = element;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onKeyDown={(event) => {
                  if (
                    event.key === "ArrowDown" ||
                    event.key === "ArrowUp" ||
                    event.key === "Home" ||
                    event.key === "End"
                  ) {
                    event.preventDefault();
                    const nextIndex =
                      event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? PRODUCT_STATUS_OPTIONS.length - 1
                          : (index +
                              (event.key === "ArrowDown" ? 1 : -1) +
                              PRODUCT_STATUS_OPTIONS.length) %
                            PRODUCT_STATUS_OPTIONS.length;
                    optionRefs.current[nextIndex]?.focus();
                  }
                }}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className={`flex min-h-10 w-full items-center justify-between rounded-xl px-3 text-left text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  selected
                    ? "bg-soft-pink/70 font-semibold text-primary"
                    : "text-text hover:bg-soft-pink/40"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${option.dotClassName}`}
                    aria-hidden="true"
                  />
                  {option.label}
                </span>
                {selected && (
                  <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // form state
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategorySlug, setSubcategorySlug] = useState("");
  const [brand, setBrand] = useState("Fifiora");
  const [sku, setSku] = useState("");
  const [priceNaira, setPriceNaira] = useState("");
  const [salePriceNaira, setSalePriceNaira] = useState("");
  const [stock, setStock] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">("PUBLISHED");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isTrending, setIsTrending] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);

  const [audienceTags, setAudienceTags] = useState<("MEN" | "WOMEN" | "UNISEX")[]>([]);
  const [collectionSlugs, setCollectionSlugs] = useState<string[]>([]);
  const [images, setImages] = useState<AdminImagePayload[]>([{ ...INITIAL_IMAGE }]);
  const [specifications, setSpecifications] = useState<AdminSpecPayload[]>([{ ...INITIAL_SPEC }]);
  const [variants, setVariants] = useState<AdminVariantPayload[]>([]);

  async function load() {
    try {
      setLoading(true);
      const [p, c, col] = await Promise.all([
        adminFetchProducts(),
        adminFetchCategories(),
        adminFetchCollections(),
      ]);
      setProducts(p);
      setCategories(c);
      setCollections(col);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function toggleArrayValue<T>(arr: T[], value: T): T[] {
    return arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
  }

  function resetForm() {
    setEditingId(null);
    setSlug("");
    setName("");
    setShortDescription("");
    setDescription("");
    setCategoryId("");
    setSubcategorySlug("");
    setBrand("Fifiora");
    setSku("");
    setPriceNaira("");
    setSalePriceNaira("");
    setStock("");
    setStatus("PUBLISHED");
    setIsFeatured(false);
    setIsTrending(false);
    setIsNewArrival(false);
    setIsBestSeller(false);
    setAudienceTags([]);
    setCollectionSlugs([]);
    setImages([{ ...INITIAL_IMAGE }]);
    setSpecifications([{ ...INITIAL_SPEC }]);
    setVariants([]);
  }

  async function handleSubmitProduct(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const selectedCategory = categories.find((c) => c.id === categoryId);
    if (!selectedCategory) {
      setError("Choose a category");
      return;
    }

    const payload: AdminProductPayload = {
      slug: slug.trim(),
      name: name.trim(),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      categoryId: selectedCategory.id,
      categorySlug: selectedCategory.slug,
      subcategorySlug: subcategorySlug.trim() || undefined,
      brand: brand.trim() || "Fifiora",
      sku: sku.trim(),
      priceKobo: Math.round(Number(priceNaira) * 100),
      salePriceKobo:
        Number(salePriceNaira) > 0
          ? Math.round(Number(salePriceNaira) * 100)
          : null,
      stock: Number(stock) || 0,
      status,
      isFeatured,
      isTrending,
      isNewArrival,
      isBestSeller,
      audienceTags,
      collectionSlugs,
      images: images
        .filter((img) => img.url.trim())
        .map((img, idx) => ({ ...img, sortOrder: idx })),
      variants: variants.filter((v) => v.sku.trim() && v.label.trim()),
      specifications: specifications
        .filter((s) => s.label.trim() && s.value.trim())
        .map((s, idx) => ({ ...s, sortOrder: idx })),
    };

    try {
      if (editingId) {
        await adminUpdateProduct(editingId, payload);
      } else {
        await adminCreateProduct(payload);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : editingId
            ? "Failed to update product"
            : "Failed to create product"
      );
    }
  }

  async function handleDelete(id: string) {
    await adminDeleteProduct(id);
    await load();
  }

  async function handleEdit(id: string) {
    try {
      setError(null);
      const detail = await adminFetchProduct(id);
      const product = detail.product;
      setEditingId(id);
      setSlug(product.slug);
      setName(product.name);
      setShortDescription(product.short_description ?? "");
      setDescription(product.description ?? "");
      setCategoryId(product.category_id ?? "");
      setSubcategorySlug(product.subcategory_slug ?? "");
      setBrand(product.brand ?? "Fifiora");
      setSku(product.sku);
      setPriceNaira((Number(product.price_kobo) / 100).toString());
      setSalePriceNaira(
        product.sale_price_kobo !== null
          ? (Number(product.sale_price_kobo) / 100).toString()
          : ""
      );
      setStock(String(product.stock));
      setStatus(product.status);
      setIsFeatured(product.is_featured);
      setIsTrending(product.is_trending);
      setIsNewArrival(product.is_new_arrival);
      setIsBestSeller(product.is_best_seller);
      setAudienceTags(detail.audienceTags);
      setCollectionSlugs(detail.collectionSlugs);
      setImages(
        detail.images.length > 0
          ? detail.images.map((image) => ({
              url: image.url,
              alt: image.alt,
              width: image.width ?? undefined,
              height: image.height ?? undefined,
              sortOrder: image.sort_order,
            }))
          : [{ ...INITIAL_IMAGE }]
      );
      setSpecifications(
        detail.specifications.length > 0
          ? detail.specifications.map((spec) => ({
              label: spec.label,
              value: spec.value,
              sortOrder: spec.sort_order,
            }))
          : [{ ...INITIAL_SPEC }]
      );
      setVariants(
        detail.variants.map((variant) => ({
          sku: variant.sku,
          label: variant.label,
          options: variant.options ?? {},
          priceKobo: Number(variant.price_kobo),
          salePriceKobo:
            variant.sale_price_kobo !== null
              ? Number(variant.sale_price_kobo)
              : null,
          stock: variant.stock,
          imageUrl: variant.image_url ?? undefined,
          imageAlt: variant.image_alt ?? undefined,
        }))
      );
      document
        .querySelector("form")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load product details"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-soft-pink text-primary">
          <Package className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-heading text-2xl font-bold text-primary">
            Products
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Create and manage your product catalogue.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmitProduct}
        className="space-y-5 rounded-3xl border border-white/80 bg-surface p-4 shadow-[0_10px_30px_rgba(109,23,61,0.07)] sm:space-y-6 sm:p-6"
      >
        <div className="flex items-center gap-3 border-b border-border/70 pb-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-soft-pink text-primary">
            {editingId ? (
              <Pencil className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div>
            <h2 className="font-heading text-lg font-bold text-text">
              {editingId ? "Edit Product" : "Create Product"}
            </h2>
            <p className="text-xs text-muted">
              {editingId
                ? "Update product details, pricing, and catalogue settings."
                : "Add product details, pricing, and catalogue settings."}
            </p>
          </div>
        </div>

        <section className={sectionClassName}>
          <div>
            <h3 className="text-sm font-semibold text-text">Product details</h3>
            <p className="mt-0.5 text-xs text-muted">
              Provide the name and descriptions customers will see.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              aria-label="Product name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Product Name"
              className={fieldClassName}
            />
            <input
              required
              aria-label="Product slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="Slug (e.g. nike-air-force-1)"
              className={fieldClassName}
            />
          </div>
          <input
            aria-label="Short description"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Short description"
            className={fieldClassName}
          />
          <textarea
            aria-label="Full description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Full description"
            className="min-h-28 w-full resize-y rounded-xl border border-border bg-white px-3.5 py-3 text-sm text-text shadow-sm transition-colors placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
          />
        </section>

        <section className={sectionClassName}>
          <div>
            <h3 className="text-sm font-semibold text-text">
              Category & brand
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Organize the product within your catalogue.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <select
              required
              aria-label="Category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={fieldClassName}
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              aria-label="Subcategory slug"
              value={subcategorySlug}
              onChange={(e) => setSubcategorySlug(e.target.value)}
              placeholder="Subcategory slug (optional)"
              className={fieldClassName}
            />
            <input
              aria-label="Brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Brand"
              className={fieldClassName}
            />
          </div>
        </section>

        <section className={sectionClassName}>
          <div>
            <h3 className="text-sm font-semibold text-text">
              Pricing & inventory
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Set a price and track available stock.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1.5 text-xs font-semibold text-muted">
              <span>SKU</span>
              <input
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Product SKU"
                className={fieldClassName}
              />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-muted">
              <span>Price (₦)</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={priceNaira}
                onChange={(e) => setPriceNaira(e.target.value)}
                placeholder="0"
                className={fieldClassName}
              />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-muted">
              <span>Sale Price (₦)</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={salePriceNaira}
                onChange={(e) => setSalePriceNaira(e.target.value)}
                placeholder="0"
                className={fieldClassName}
              />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-muted">
              <span>Stock</span>
              <input
                type="number"
                min={0}
                step={1}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="0"
                className={fieldClassName}
              />
            </label>
          </div>
        </section>

        <section className={sectionClassName}>
          <div>
            <h3 className="text-sm font-semibold text-text">
              Visibility & tags
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Choose the product status and storefront placements.
            </p>
          </div>
          <label className="block max-w-sm space-y-1.5 text-xs font-semibold text-muted">
            <span>Product status</span>
            <ProductStatusDropdown
              value={status}
              onChange={setStatus}
            />
          </label>

          {/* Flags */}
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-white px-3 text-xs font-medium text-text transition-colors hover:border-primary/30 hover:bg-soft-pink/40">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#6D173D]"
              />
              Featured
            </label>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-white px-3 text-xs font-medium text-text transition-colors hover:border-primary/30 hover:bg-soft-pink/40">
              <input
                type="checkbox"
                checked={isTrending}
                onChange={(e) => setIsTrending(e.target.checked)}
                className="h-4 w-4 accent-[#6D173D]"
              />
              Trending
            </label>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-white px-3 text-xs font-medium text-text transition-colors hover:border-primary/30 hover:bg-soft-pink/40">
              <input
                type="checkbox"
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
                className="h-4 w-4 accent-[#6D173D]"
              />
              New Arrival
            </label>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-white px-3 text-xs font-medium text-text transition-colors hover:border-primary/30 hover:bg-soft-pink/40">
              <input
                type="checkbox"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
                className="h-4 w-4 accent-[#6D173D]"
              />
              Best Seller
            </label>
          </div>

        {/* Audience */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted">Audience tags</p>
          <div className="flex flex-wrap gap-2">
            {(["MEN", "WOMEN", "UNISEX"] as const).map((tag) => {
              const active = audienceTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setAudienceTags(toggleArrayValue(audienceTags, tag))
                  }
                  aria-pressed={active}
                  className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors focus:outline-none focus:ring-4 focus:ring-primary/10 ${
                    active
                      ? "bg-primary text-white"
                      : "border border-border bg-white text-text hover:border-primary/30 hover:bg-soft-pink/40"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Collections */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted">Collections</p>
          <div className="flex flex-wrap gap-2">
            {collections.map((col) => {
              const active = collectionSlugs.includes(col.slug);
              return (
                <button
                  key={col.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setCollectionSlugs(
                      toggleArrayValue(collectionSlugs, col.slug),
                    )
                  }
                  className={`max-w-full rounded-full px-3.5 py-2 text-xs font-semibold transition-colors focus:outline-none focus:ring-4 focus:ring-primary/10 ${
                    active
                      ? "bg-primary text-white"
                      : "border border-border bg-white text-text hover:border-primary/30 hover:bg-soft-pink/40"
                  }`}
                >
                  {col.name}
                </button>
              );
            })}
          </div>
        </div>
        </section>

        {/* Images */}
        <section className={sectionClassName}>
          <div>
            <h3 className="text-sm font-semibold text-text">Product images</h3>
            <p className="mt-0.5 text-xs text-muted">
              Add image URLs and descriptive alt text.
            </p>
          </div>
          <div className="space-y-3">
            {images.map((img, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  aria-label={`Image ${idx + 1} URL`}
                  value={img.url}
                  onChange={(e) => {
                    const next = [...images];
                    next[idx] = { ...next[idx], url: e.target.value };
                    setImages(next);
                  }}
                  placeholder="Image URL"
                  className={fieldClassName}
                />
                <input
                  aria-label={`Image ${idx + 1} alt text`}
                  value={img.alt}
                  onChange={(e) => {
                    const next = [...images];
                    next[idx] = { ...next[idx], alt: e.target.value };
                    setImages(next);
                  }}
                  placeholder="Alt text"
                  className={fieldClassName}
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setImages([...images, { ...INITIAL_IMAGE }])}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-primary/20 px-4 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-soft-pink focus:outline-none focus:ring-4 focus:ring-primary/10"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Image
          </button>
        </section>

        {/* Specs */}
        <section className={sectionClassName}>
          <div>
            <h3 className="text-sm font-semibold text-text">Specifications</h3>
            <p className="mt-0.5 text-xs text-muted">
              Add useful product details such as material or fit.
            </p>
          </div>
          <div className="space-y-3">
            {specifications.map((spec, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  aria-label={`Specification ${idx + 1} label`}
                  value={spec.label}
                  onChange={(e) => {
                    const next = [...specifications];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setSpecifications(next);
                  }}
                  placeholder="Label (e.g. Material)"
                  className={fieldClassName}
                />
                <input
                  aria-label={`Specification ${idx + 1} value`}
                  value={spec.value}
                  onChange={(e) => {
                    const next = [...specifications];
                    next[idx] = { ...next[idx], value: e.target.value };
                    setSpecifications(next);
                  }}
                  placeholder="Value (e.g. Leather)"
                  className={fieldClassName}
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              setSpecifications([...specifications, { ...INITIAL_SPEC }])
            }
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-primary/20 px-4 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-soft-pink focus:outline-none focus:ring-4 focus:ring-primary/10"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Specification
          </button>
        </section>

        <div className="border-t border-border/70 pt-4 sm:flex sm:justify-end sm:gap-3">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="mb-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 text-sm font-semibold text-text hover:bg-soft-pink/40 sm:mb-0 sm:w-auto"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Cancel</span>
            </button>
          )}
          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md focus:outline-none focus:ring-4 focus:ring-primary/20 sm:w-auto"
          >
            {editingId ? (
              <Pencil className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{editingId ? "Save Changes" : "Create Product"}</span>
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-3xl border border-white/80 bg-surface shadow-[0_10px_30px_rgba(109,23,61,0.07)]">
        <div className="flex items-center justify-between border-b border-border/70 bg-soft-pink/50 px-5 py-4">
          <div>
            <h2 className="font-heading text-base font-bold text-text">
              Existing Products
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {products.length} {products.length === 1 ? "product" : "products"}
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-primary shadow-sm">
            {products.length}
          </span>
        </div>

        {loading ? (
          <p className="p-6 text-center text-sm text-muted">
            Loading products...
          </p>
        ) : products.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">No products yet.</p>
        ) : (
          <ul className="max-h-96 divide-y divide-border overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {products.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-soft-pink/20 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-text">
                    {p.name}{" "}
                    <span className="text-xs font-normal text-muted">
                      ({p.sku})
                    </span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="font-medium text-text">
                      ₦{(p.priceKobo / 100).toLocaleString()}
                    </span>
                    <span>Stock: {p.stock}</span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        p.status === "PUBLISHED"
                          ? "bg-emerald-50 text-emerald-700"
                          : p.status === "DRAFT"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-end gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => handleEdit(p.id)}
                    aria-label={`Edit ${p.name}`}
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-primary/10 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 focus:outline-none focus:ring-4 focus:ring-primary/10"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    aria-label={`Delete ${p.name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 transition-colors hover:bg-red-100 focus:outline-none focus:ring-4 focus:ring-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}