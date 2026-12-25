"use client";

import { useEffect, useState } from "react";
import { Tag, Plus, Trash2 } from "lucide-react";
import {
  AdminCollection,
  adminCreateCollection,
  adminDeleteCollection,
  adminFetchCollections,
  adminUpdateCollection,
} from "@/services/admin.service";

const fieldClassName =
  "h-11 w-full rounded-xl border border-border/80 bg-background px-4 text-sm text-text shadow-sm outline-none transition-all placeholder:text-muted/80 hover:border-primary/40 focus:border-primary focus:ring-4 focus:ring-primary/10";

export default function AdminCollectionsPage() {
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [isCurated, setIsCurated] = useState(true);

  async function load() {
    try {
      setLoading(true);
      const data = await adminFetchCollections();
      setCollections(data);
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
      await adminCreateCollection({
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || undefined,
        isCurated,
        isActive: true,
      });
      setName("");
      setSlug("");
      setDescription("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
    }
  }

  async function handleToggle(col: AdminCollection) {
    await adminUpdateCollection(col.id, { isActive: !col.isActive });
    await load();
  }

  async function handleDelete(id: string) {
    await adminDeleteCollection(id);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-primary shadow-sm ring-1 ring-primary/10">
          <Tag className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-heading text-2xl font-bold text-primary">
            Collections
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            Group products into themed collections.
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
              Create Collection
            </h2>
            <p className="text-xs text-muted">
              Create a collection to group related products.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            required
            aria-label="Collection name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (e.g. New Arrivals)"
            className={fieldClassName}
          />
          <input
            required
            aria-label="Collection slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Slug (e.g. new-arrivals)"
            className={fieldClassName}
          />
        </div>

        <input
          aria-label="Collection description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optional)"
          className={fieldClassName}
        />

        <div className="flex flex-col gap-4 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl bg-soft-pink/60 px-4 text-sm font-medium text-text">
            <input
              type="checkbox"
              checked={isCurated}
              onChange={(e) => setIsCurated(e.target.checked)}
              className="h-4 w-4 accent-[#6D173D]"
            />
            <span>Curated collection</span>
          </label>

          <button
            type="submit"
            className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md focus:outline-none focus:ring-4 focus:ring-primary/20 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Collection</span>
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-3xl border border-white/80 bg-surface shadow-[0_10px_30px_rgba(109,23,61,0.07)]">
        <div className="flex items-center justify-between border-b border-border/70 bg-soft-pink/50 px-5 py-4">
          <div>
            <h2 className="font-heading text-base font-bold text-text">
              Existing Collections
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {collections.length}{" "}
              {collections.length === 1 ? "collection" : "collections"}
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-primary shadow-sm">
            {collections.length}
          </span>
        </div>

        {loading ? (
          <p className="p-6 text-center text-xs text-muted">Loading...</p>
        ) : collections.length === 0 ? (
          <p className="p-6 text-center text-xs text-muted">
            No collections yet.
          </p>
        ) : (
          <ul className="max-h-40 divide-y divide-border overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:max-h-48">
            {collections.map((col) => (
              <li
                key={col.id}
                className="flex flex-col gap-3 px-5 py-4 text-sm transition-colors hover:bg-soft-pink/20 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-text">
                    {col.name}{" "}
                    <span className="text-xs font-normal text-muted">
                      ({col.slug})
                    </span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    <span
                      className={
                        col.isActive
                          ? "rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700"
                          : "rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600"
                      }
                    >
                      {col.isActive ? "Active" : "Inactive"}
                    </span>
                    <span
                      className={
                        col.isCurated
                          ? "rounded-full bg-soft-pink px-2.5 py-1 font-medium text-primary"
                          : "rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600"
                      }
                    >
                      {col.isCurated ? "Curated" : "Not curated"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggle(col)}
                    className="rounded-full border border-primary/20 px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-soft-pink"
                  >
                    {col.isActive ? "Deactivate" : "Activate"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(col.id)}
                    aria-label={`Delete ${col.name}`}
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