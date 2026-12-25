"use client";

import { useEffect, useState } from "react";
import { Layers, Plus, Trash2 } from "lucide-react";
import {
  AdminCategory,
  adminCreateCategory,
  adminDeleteCategory,
  adminFetchCategories,
  adminUpdateCategory,
} from "@/services/admin.service";

const fieldClassName =
  "h-11 w-full rounded-xl border border-border/80 bg-background px-4 text-sm text-text shadow-sm outline-none transition-all placeholder:text-muted/80 hover:border-primary/40 focus:border-primary focus:ring-4 focus:ring-primary/10";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("");

  async function load() {
    try {
      setLoading(true);
      const data = await adminFetchCategories();
      setCategories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await adminCreateCategory({
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || undefined,
        sortOrder: Number(sortOrder) || 0,
        isActive: true,
      });
      setName("");
      setSlug("");
      setDescription("");
      setSortOrder("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
    }
  }

  async function handleToggle(cat: AdminCategory) {
    await adminUpdateCategory(cat.id, { isActive: !cat.isActive });
    await load();
  }

  async function handleDelete(id: string) {
    await adminDeleteCategory(id);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-primary shadow-sm ring-1 ring-primary/10">
          <Layers className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-heading text-2xl font-bold text-primary">
            Categories
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            Organize the products in your store.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 shadow-sm"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="space-y-5 rounded-3xl border border-white/80 bg-surface p-5 shadow-[0_10px_30px_rgba(109,23,61,0.07)] sm:p-6"
      >
        <div className="flex items-center gap-3 border-b border-border/70 pb-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-soft-pink text-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-lg font-bold text-text">
              Create Category
            </h2>
            <p className="text-xs text-muted">
              Add a category to organize your products.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            required
            aria-label="Category name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (e.g. Footwear)"
            className={fieldClassName}
          />
          <input
            required
            aria-label="Category slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Slug (e.g. footwear)"
            className={fieldClassName}
          />
        </div>

        <input
          aria-label="Category description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optional)"
          className={fieldClassName}
        />

        <div className="flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center">
          <input
            type="number"
            aria-label="Sort order"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            placeholder="0"
            className={`${fieldClassName} sm:w-36`}
          />

          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md focus:outline-none focus:ring-4 focus:ring-primary/20 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Category</span>
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-3xl border border-white/80 bg-surface shadow-[0_10px_30px_rgba(109,23,61,0.07)]">
        <div className="flex items-center justify-between border-b border-border/70 bg-soft-pink/50 px-5 py-4">
          <div>
            <h2 className="font-heading text-base font-bold text-text">
              Existing Categories
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {categories.length} {categories.length === 1 ? "category" : "categories"}
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-primary shadow-sm">
            {categories.length}
          </span>
        </div>

        {loading ? (
          <p className="p-6 text-center text-xs text-muted">Loading...</p>
        ) : categories.length === 0 ? (
          <p className="p-6 text-center text-xs text-muted">
            No categories yet.
          </p>
        ) : (
          <ul className="max-h-40 divide-y divide-border overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:max-h-48">
            {categories.map((cat) => (
              <li
                key={cat.id}
                className="flex flex-col gap-3 px-5 py-4 text-sm transition-colors hover:bg-soft-pink/20 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-text">
                    {cat.name}{" "}
                    <span className="text-xs font-normal text-muted">
                      ({cat.slug})
                    </span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    <span
                      className={
                        cat.isActive
                          ? "rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700"
                          : "rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600"
                      }
                    >
                      {cat.isActive ? "Active" : "Inactive"}
                    </span>
                    <span>Sort order: {cat.sortOrder}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggle(cat)}
                    className="rounded-full border border-primary/20 px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-soft-pink"
                  >
                    {cat.isActive ? "Deactivate" : "Activate"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id)}
                    aria-label={`Delete ${cat.name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-600 transition-colors hover:bg-red-100 focus:outline-none focus:ring-4 focus:ring-red-100"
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