"use client";

import { useMemo, useState } from "react";
import { Edit3, Plus, Search, Trash2, Upload, X } from "lucide-react";
import type {
  CafeSettings,
  Category,
  DietaryTag,
  MenuAddon,
  MenuItem,
  ProceduralDishType,
} from "@/types/cafe";

interface MenuManagerTabProps {
  settings: CafeSettings;
  categories: Category[];
  items: MenuItem[];
  addons: MenuAddon[];
  onRefresh: () => Promise<void>;
}

interface ItemDraft {
  id?: string;
  category_id: string;
  name: string;
  description: string;
  tasting_note: string;
  base_price: string;
  image_url: string;
  model_url: string;
  procedural_type: ProceduralDishType;
  is_chef_pick: boolean;
  is_available_today: boolean;
  prep_time_mins: string;
  dietary_tag: DietaryTag;
  addon_ids: string[];
}

function emptyDraft(defaultCategoryId: string): ItemDraft {
  return {
    category_id: defaultCategoryId,
    name: "",
    description: "",
    tasting_note: "",
    base_price: "250",
    image_url: "",
    model_url: "",
    procedural_type: "coffee",
    is_chef_pick: false,
    is_available_today: true,
    prep_time_mins: "10",
    dietary_tag: "veg",
    addon_ids: [],
  };
}

export function MenuManagerTab({
  settings,
  categories,
  items,
  addons,
  onRefresh,
}: MenuManagerTabProps) {
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ItemDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const cat = (categoryMap.get(item.category_id) ?? "").toLowerCase();
      return item.name.toLowerCase().includes(q) || cat.includes(q);
    });
  }, [categoryMap, items, searchQuery]);

  const handleToggleAvailability = async (item: MenuItem) => {
    setTogglingId(item.id);
    await fetch(`/api/admin/menu/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_available_today: !item.is_available_today }),
    });
    await onRefresh();
    setTogglingId(null);
  };

  const openEdit = (item: MenuItem) => {
    setErrorMsg(null);
    setDraft({
      id: item.id,
      category_id: item.category_id,
      name: item.name,
      description: item.description,
      tasting_note: item.tasting_note,
      base_price: String(item.base_price),
      image_url: item.image_url ?? "",
      model_url: item.model_url ?? "",
      procedural_type: item.procedural_type,
      is_chef_pick: item.is_chef_pick,
      is_available_today: item.is_available_today,
      prep_time_mins: String(item.prep_time_mins),
      dietary_tag: item.dietary_tag,
      addon_ids: (item.addons ?? []).map((a) => a.id),
    });
  };

  const handleDelete = async (item: MenuItem) => {
    if (!window.confirm(`Remove "${item.name}" from the menu?`)) return;
    await fetch(`/api/admin/menu/${item.id}`, { method: "DELETE" });
    await onRefresh();
  };

  const handleUploadAsset = async (
    file: File,
    field: "image_url" | "model_url"
  ) => {
    setUploadingField(field);
    setErrorMsg(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", field === "model_url" ? "models" : "images");

    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setErrorMsg(data.error || "Upload failed.");
      } else if (draft) {
        setDraft({ ...draft, [field]: data.url });
      }
    } catch {
      setErrorMsg("Asset upload failed.");
    } finally {
      setUploadingField(null);
    }
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || saving) return;
    setSaving(true);
    setErrorMsg(null);

    const payload = {
      category_id: draft.category_id,
      name: draft.name.trim(),
      description: draft.description.trim(),
      tasting_note: draft.tasting_note.trim(),
      base_price: Number(draft.base_price) || 0,
      image_url: draft.image_url.trim() || null,
      model_url: draft.model_url.trim() || null,
      procedural_type: draft.procedural_type,
      is_chef_pick: draft.is_chef_pick,
      is_available_today: draft.is_available_today,
      prep_time_mins: Number(draft.prep_time_mins) || 10,
      dietary_tag: draft.dietary_tag,
      addon_ids: draft.addon_ids,
    };

    const url = draft.id ? `/api/admin/menu/${draft.id}` : "/api/admin/menu";
    const method = draft.id ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    setSaving(false);

    if (!res.ok) {
      setErrorMsg(data.error || "Could not save dish.");
      return;
    }

    setDraft(null);
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-espresso">
            Menu &amp; Daily Availability ({items.length} plates)
          </h2>
          <p className="text-xs text-roast">
            Toggle off sold-out items—customer menus grey them out immediately.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setDraft(emptyDraft(categories[0]?.id ?? ""));
          }}
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-terracotta px-5 text-xs font-semibold text-card hover:bg-terracotta-press"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          Add New Dish
        </button>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-crumb"
          strokeWidth={1.8}
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search dish or category to mark Available / Sold Out..."
          aria-label="Search menu stock"
          className="min-h-11 w-full rounded-2xl border border-espresso/15 bg-card py-2 pr-10 pl-10 text-sm text-espresso placeholder:text-crumb focus:border-terracotta focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {visibleItems.map((item) => (
          <div
            key={item.id}
            className={`card-paper flex items-center justify-between gap-3 rounded-2xl p-4 ${
              !item.is_available_today ? "opacity-70" : ""
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate font-display text-base font-semibold text-espresso">
                  {item.name}
                </span>
                {item.is_chef_pick && (
                  <span className="shrink-0 rounded-full bg-saffron/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-espresso">
                    Chef Pick
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-mono text-xs text-roast">
                {categoryMap.get(item.category_id) ?? "Menu"} ·{" "}
                {settings.currency_symbol}
                {item.base_price} · {item.procedural_type}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={togglingId === item.id}
                onClick={() => handleToggleAvailability(item)}
                className={`min-h-11 rounded-full px-3.5 font-mono text-xs font-semibold transition-colors ${
                  item.is_available_today
                    ? "bg-sage text-card"
                    : "border border-bordeaux/40 bg-bordeaux/10 text-bordeaux"
                }`}
              >
                {item.is_available_today ? "Available" : "Sold Out"}
              </button>

              <button
                type="button"
                onClick={() => openEdit(item)}
                aria-label={`Edit ${item.name}`}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-espresso/15 bg-paper text-espresso hover:bg-paper-deep"
              >
                <Edit3 className="h-4 w-4" strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => handleDelete(item)}
                aria-label={`Delete ${item.name}`}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-espresso/15 bg-paper text-crumb hover:text-bordeaux"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Dish Modal */}
      {draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveDraft}
            className="card-paper max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl p-6"
          >
            <div className="flex items-center justify-between border-b border-espresso/12 pb-3">
              <h3 className="font-display text-xl font-semibold text-espresso">
                {draft.id ? "Edit Dish" : "Add New Dish"}
              </h3>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 bg-paper text-espresso"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-mono text-[11px] uppercase text-roast">
                    Dish Name
                  </label>
                  <input
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-3"
                  />
                </div>
                <div>
                  <label className="font-mono text-[11px] uppercase text-roast">
                    Category
                  </label>
                  <select
                    value={draft.category_id}
                    onChange={(e) =>
                      setDraft({ ...draft, category_id: e.target.value })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-3"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-mono text-[11px] uppercase text-roast">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft({ ...draft, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-espresso/20 bg-paper p-3"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-mono text-[11px] uppercase text-roast">
                    Price ({settings.currency_symbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={draft.base_price}
                    onChange={(e) =>
                      setDraft({ ...draft, base_price: e.target.value })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="font-mono text-[11px] uppercase text-roast">
                    3D Model Type
                  </label>
                  <select
                    value={draft.procedural_type}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        procedural_type: e.target.value as ProceduralDishType,
                      })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-2.5"
                  >
                    <option value="coffee">coffee</option>
                    <option value="pizza">pizza</option>
                    <option value="burger">burger</option>
                    <option value="pastry">pastry</option>
                    <option value="beverage">beverage</option>
                    <option value="none">none</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono text-[11px] uppercase text-roast">
                    Dietary
                  </label>
                  <select
                    value={draft.dietary_tag}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        dietary_tag: e.target.value as DietaryTag,
                      })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-2.5"
                  >
                    <option value="veg">veg</option>
                    <option value="vegan">vegan</option>
                    <option value="egg">egg</option>
                    <option value="non-veg">non-veg</option>
                  </select>
                </div>
              </div>

              {/* Photo & GLB URLs */}
              <div className="space-y-2.5">
                <div>
                  <label className="font-mono text-[11px] uppercase text-roast">
                    Dish Photo URL (optional fallback)
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      value={draft.image_url}
                      onChange={(e) =>
                        setDraft({ ...draft, image_url: e.target.value })
                      }
                      placeholder="https://..."
                      className="min-h-11 flex-1 rounded-xl border border-espresso/20 bg-paper px-3 text-xs"
                    />
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-xl border border-espresso/20 bg-paper-deep px-3 text-xs font-semibold">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingField === "image_url" ? "..." : "Upload"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadAsset(f, "image_url");
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="font-mono text-[11px] uppercase text-roast">
                    Custom .GLB 3D Model URL (optional)
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      value={draft.model_url}
                      onChange={(e) =>
                        setDraft({ ...draft, model_url: e.target.value })
                      }
                      placeholder="https://.../dish.glb"
                      className="min-h-11 flex-1 rounded-xl border border-espresso/20 bg-paper px-3 text-xs"
                    />
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-xl border border-espresso/20 bg-paper-deep px-3 text-xs font-semibold">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingField === "model_url" ? "..." : "Upload"}
                      <input
                        type="file"
                        accept=".glb,.gltf"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadAsset(f, "model_url");
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Add-ons checkboxes */}
              <div>
                <p className="font-mono text-[11px] uppercase text-roast">
                  Allowed Add-Ons
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {addons.map((addon) => {
                    const checked = draft.addon_ids.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            addon_ids: checked
                              ? draft.addon_ids.filter((id) => id !== addon.id)
                              : [...draft.addon_ids, addon.id],
                          })
                        }
                        className={`rounded-full border px-3 py-1 text-xs font-medium ${
                          checked
                            ? "border-terracotta bg-terracotta text-card"
                            : "border-espresso/15 bg-paper text-roast"
                        }`}
                      >
                        {addon.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-espresso">
                <input
                  type="checkbox"
                  checked={draft.is_chef_pick}
                  onChange={(e) =>
                    setDraft({ ...draft, is_chef_pick: e.target.checked })
                  }
                />
                Feature as Chef&apos;s Pick on customer menu
              </label>

              {errorMsg && (
                <p className="rounded-xl bg-bordeaux/10 px-3 py-2 text-xs text-bordeaux">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex min-h-12 w-full items-center justify-center rounded-full bg-espresso px-5 text-sm font-semibold text-card hover:bg-terracotta"
              >
                {saving ? "Saving..." : draft.id ? "Save Changes" : "Create Dish"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
