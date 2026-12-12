"use client";

import ProductImage from "./ProductImage";

import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  BookOpen,
  UtensilsCrossed,
  Plus,
  Store,
  Building2,
  RefreshCw,
  Pencil,
  ImagePlus,
  X,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Archive,
} from "lucide-react";

import {
  query,
  useData,
  type Page,
  type RecordRow,
} from "@/components/module01/client";

import {
  menuRequest,
  menuEndpoint,
  menuPage,
  generateMenuCode,
} from "@/modules/menu/services/menu-api";

import type {
  MenuRecord,
  MenuItem,
  MenuOptions,
  MenuStatistics,
  MenuImage,
} from "@/types/menu";

const card =
  "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#575bd5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#484cba] disabled:opacity-50";

function message(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to complete this operation.";
}

function title(value: string) {
  return value.replaceAll("_", " ")
    .replace(/^./, (character) => character.toUpperCase());
}

function useLoad<T>(
  path: string | null,
  revision = 0,
) {
  const [result, setResult] = useState<{
    path: string;
    revision: number;
    data?: T;
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (!path) return;

    const controller = new AbortController();

    menuRequest<T>(
      path,
      "GET",
      undefined,
      controller.signal,
    )
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ path, revision, data });
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setResult({
            path,
            revision,
            error: message(cause),
          });
        }
      });

    return () => controller.abort();
  }, [path, revision]);

  const current =
    result?.path === path &&
    result?.revision === revision
      ? result
      : null;

  return {
    data: current?.data,
    error: current?.error,
    loading: Boolean(path && !current),
  };
}

function Feedback({
  error,
}: {
  error?: string;
}) {
  return error ? (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
    >
      <AlertCircle size={18} className="shrink-0" />
      {error}
    </div>
  ) : null;
}

function Loading() {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
      <LoaderCircle
        size={18}
        className="animate-spin text-[#575bd5]"
      />
      Loading...
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-slate-700">
      {label}
      {children}
    </label>
  );
}

function Pager({
  page,
  last,
  change,
}: {
  page: number;
  last: number;
  change: (value: number) => void;
}) {
  if (last <= 1) return null;

  return (
    <div className="mt-4 flex items-center justify-between">
      <button
        className={button}
        disabled={page <= 1}
        onClick={() => change(page - 1)}
      >
        <ChevronLeft size={16} />
        Previous
      </button>

      <span className="text-xs text-slate-500">
        Page {page} of {last}
      </span>

      <button
        className={button}
        disabled={page >= last}
        onClick={() => change(page + 1)}
      >
        Next
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

function Modal({
  heading,
  children,
  close,
}: {
  heading: string;
  children: ReactNode;
  close: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
      >
        <header className="flex items-center justify-between border-b border-slate-100 p-5">
          <h2 className="font-semibold">{heading}</h2>

          <button
            className={button}
            onClick={close}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </header>

        <div className="p-5">
          {children}
        </div>
      </section>
    </div>
  );
}

function RecordForm({
  options,
  record,
  kind,
  save,
}: {
  options: MenuOptions;
  record?: MenuRecord;
  kind: "menu" | "category";
  save: (data: object) => Promise<void>;
}) {
  const [name, setName] = useState(record?.name ?? "");
  const [description, setDescription] = useState(
    record?.description ?? "",
  );
  const [type, setType] = useState(
    record?.type ??
    Object.keys(options.configuration.menu_types)[0],
  );
  const [status, setStatus] = useState(record?.status ?? "active");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await save({
        name: name.trim(),
        description: description.trim() || null,
        ...(kind === "menu" ? { type } : {}),
        ...(kind === "category" && record
          ? { status }
          : {}),
        ...(!record
          ? {
              code: generateMenuCode(
                kind === "menu" ? "MENU" : "CAT",
              ),
            }
          : {}),
      });
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Feedback error={error} />

      <Field label={`${kind === "menu" ? "Menu" : "Category"} name *`}>
        <input
          className={input}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={150}
          required
        />
      </Field>

      {kind === "menu" && (
        <Field label="Menu type *">
          <select
            className={input}
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            {Object.entries(
              options.configuration.menu_types,
            ).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Field>
      )}

      {kind === "category" && record && (
        <Field label="Status">
          <select
            className={input}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {options.configuration.statuses.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </Field>
      )}

      <Field label="Description (optional)">
        <textarea
          className={input}
          rows={3}
          value={description}
          maxLength={5000}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>

      {!record && (
        <p className="text-xs text-slate-500">
          A unique code will be generated automatically.
        </p>
      )}

      <button
        type="submit"
        className={`${primary} w-full`}
        disabled={busy || !name.trim()}
      >
        {busy ? "Saving..." : "Save " + kind}
      </button>
    </form>
  );
}

function ItemForm({
  options,
  categories,
  stations,
  item,
  save,
}: {
  options: MenuOptions;
  categories: MenuRecord[];
  stations: MenuRecord[];
  item?: MenuItem;
  save: (data: object) => Promise<void>;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(
    item?.description ?? "",
  );
  const [category, setCategory] = useState(
    item?.category?.public_id ?? "",
  );
  const [station, setStation] = useState(
    item?.preparation_station?.public_id ?? "",
  );
  const [type, setType] = useState(item?.item_type ?? "food");
  const [price, setPrice] = useState(item?.price ?? "");
  const [minutes, setMinutes] = useState(
    item?.preparation_minutes?.toString() ?? "",
  );
  const [status, setStatus] = useState(item?.status ?? "active");
  const [allergens, setAllergens] = useState<string[]>(
    item?.allergens ?? [],
  );
  const [flags, setFlags] = useState({
    is_featured: item?.is_featured ?? false,
    is_vegetarian: item?.is_vegetarian ?? false,
    is_vegan: item?.is_vegan ?? false,
    contains_alcohol: item?.contains_alcohol ?? false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy || !category || !station) return;

    setBusy(true);
    setError("");

    try {
      await save({
        name: name.trim(),
        description: description.trim() || null,
        category_public_id: category,
        station_public_id: station,
        item_type: type,
        preparation_minutes: minutes ? Number(minutes) : null,
        allergens,
        ...flags,
        ...(item
          ? { status }
          : {
              price,
              code: generateMenuCode("ITEM"),
            }),
      });
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Feedback error={error} />

      <Field label="Product name *">
        <input
          className={input}
          required
          maxLength={150}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Grilled chicken"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category *">
          <select
            className={input}
            required
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">Select category</option>

            {categories
              .filter((record) => record.status === "active")
              .map((record) => (
                <option
                  key={record.public_id}
                  value={record.public_id}
                >
                  {record.name}
                </option>
              ))}
          </select>
        </Field>

        <Field label="Preparation station *">
          <select
            className={input}
            required
            value={station}
            onChange={(event) => setStation(event.target.value)}
          >
            <option value="">Select kitchen or bar</option>

            {stations.map((record) => (
              <option
                key={record.public_id}
                value={record.public_id}
              >
                {record.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Item type *">
          <select
            className={input}
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            {options.configuration.item_types.map((value) => (
              <option key={value} value={value}>
                {title(value)}
              </option>
            ))}
          </select>
        </Field>

        {!item && (
          <Field label={`Price (${options.currency}) *`}>
            <input
              className={input}
              value={price}
              inputMode="decimal"
              pattern="[0-9]{1,9}([.][0-9]{1,2})?"
              required
              onChange={(event) => setPrice(event.target.value)}
              placeholder="15000"
            />
          </Field>
        )}

        <Field label="Preparation minutes">
          <input
            className={input}
            type="number"
            min={1}
            max={options.configuration.maximum_preparation_minutes}
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
          />
        </Field>

        {item && (
          <Field label="Status">
            <select
              className={input}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              {options.configuration.statuses.map((value) => (
                <option key={value} value={value}>
                  {title(value)}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>

      <Field label="Description">
        <textarea
          className={input}
          rows={3}
          maxLength={5000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">
          Product information
        </h3>

        {Object.entries(flags).map(([key, value]) => (
          <label
            key={key}
            className="flex items-center gap-2 text-sm"
          >
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#575bd5]"
              checked={value}
              onChange={(event) => setFlags((current) => ({
                ...current,
                [key]: event.target.checked,
              }))}
            />

            {title(key.replace(/^is_/, ""))}
          </label>
        ))}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">
          Allergens
        </h3>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {options.configuration.allergens.map((value) => (
            <label
              key={value}
              className="flex items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                className="accent-[#575bd5]"
                checked={allergens.includes(value)}
                onChange={(event) =>
                  setAllergens((current) =>
                    event.target.checked
                      ? [...current, value]
                      : current.filter((entry) => entry !== value)
                  )
                }
              />

              {title(value)}
            </label>
          ))}
        </div>
      </div>

      <button
        type="submit"
        className={`${primary} w-full`}
        disabled={busy || !name.trim() || !category || !station}
      >
        {busy ? "Saving..." : "Save product"}
      </button>
    </form>
  );
}

function PriceForm({
  item,
  currency,
  save,
}: {
  item: MenuItem;
  currency: string;
  save: (data: object) => Promise<void>;
}) {
  const [price, setPrice] = useState(item.price);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await save({ price, reason: reason.trim() });
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Feedback error={error} />

      <p className="text-sm text-slate-500">
        Current price: {item.price} {currency}
      </p>

      <Field label={`New price (${currency})`}>
        <input
          className={input}
          inputMode="decimal"
          pattern="[0-9]{1,9}([.][0-9]{1,2})?"
          required
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
      </Field>

      <Field label="Reason for price change *">
        <textarea
          className={input}
          required
          maxLength={1000}
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>

      <button
        className={`${primary} w-full`}
        disabled={busy || !reason.trim()}
      >
        {busy ? "Updating..." : "Update price"}
      </button>
    </form>
  );
}

function ImageManager({
  parameters,
  options,
}: {
  parameters: Record<string, string>;
  options: MenuOptions;
}) {
  const [revision, setRevision] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const images = useLoad<{ data: MenuImage[] }>(
    menuEndpoint(
      "MenuContentController",
      "images",
      parameters,
    ),
    revision,
  );

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file || busy) return;

    if (
      file.size >
      options.content.image_maximum_kilobytes * 1024
    ) {
      setError("Image exceeds the allowed file size.");
      return;
    }

    if (!options.content.image_mime_types.includes(file.type)) {
      setError("Please select a JPEG, PNG or WebP image.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const data = new FormData();

      data.set("image", file);
      data.set("alt_text", alt);

      await menuRequest(
        menuEndpoint(
          "MenuContentController",
          "upload",
          parameters,
          "POST",
        ),
        "POST",
        data,
      );

      setFile(null);
      setAlt("");
      setRevision((value) => value + 1);

    } catch (cause) {
      setError(message(cause));

    } finally {
      setBusy(false);
    }
  }

  async function imageAction(
    image: MenuImage,
    action: "primary" | "remove",
  ) {
    if (busy) return;

    if (
      action === "remove" &&
      !window.confirm("Remove this product image?")
    ) return;

    setBusy(true);
    setError("");

    try {
      const values = {
        ...parameters,
        image: image.public_id,
      };

      const method = action === "remove" ? "DELETE" : "PATCH";

      await menuRequest(
        menuEndpoint(
          "MenuContentController",
          action,
          values,
          method,
        ),
        method,
        {},
      );

      setRevision((value) => value + 1);

    } catch (cause) {
      setError(message(cause));

    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Feedback error={error || images.error} />

      <form onSubmit={upload} className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50 p-6 text-center">
          <ImagePlus size={34} className="text-[#575bd5]" />

          <span className="text-sm font-semibold">
            {file?.name ?? "Select product image"}
          </span>

          <span className="text-xs text-slate-500">
            JPEG, PNG or WebP
          </span>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="max-w-full text-xs"
            onChange={(event) =>
              setFile(event.target.files?.[0] ?? null)
            }
          />
        </label>

        <Field label="Image description">
          <input
            className={input}
            maxLength={255}
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
          />
        </Field>

        <button
          className={primary}
          disabled={
            busy ||
            !file ||
            (images.data?.data.length ?? 0) >=
              options.configuration.maximum_images_per_item
          }
        >
          {busy ? "Processing..." : "Upload image"}
        </button>
      </form>

      {images.loading && <Loading />}

      {images.data?.data.map((image) => (
        <article
          key={image.public_id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
        >
          <div className="w-full">
            <ProductImage
              key={`${image.public_id}:${revision}`}
              src={`/api/menu/${menuEndpoint(
                "MenuContentController",
                "preview",
                {
                  ...parameters,
                  image: image.public_id,
                },
              )}`}
              name={image.alt_text || "Product image"}
              compact
            />

            <p className="mt-3 text-sm font-semibold">
              {image.alt_text || "Product image"}
            </p>

            <p className="text-xs text-slate-500">
              {image.width} × {image.height}
              {" · "}
              {image.is_primary ? "Primary image" : "Gallery image"}
            </p>
          </div>

          <div className="flex gap-2">
            {!image.is_primary && (
              <button
                className={button}
                disabled={busy}
                onClick={() => void imageAction(image, "primary")}
              >
                Set primary
              </button>
            )}

            <button
              className={`${button} text-red-600`}
              disabled={busy}
              onClick={() => void imageAction(image, "remove")}
            >
              Remove
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

type Dialog =
  | { type: "menu"; record?: MenuRecord }
  | { type: "category"; record?: MenuRecord }
  | { type: "item"; item?: MenuItem }
  | { type: "price"; item: MenuItem }
  | { type: "images"; item: MenuItem };

function Workspace({
  hotel,
  outlet,
}: {
  hotel: string;
  outlet: string;
}) {
  const base = `hotels/${hotel}/outlets/${outlet}`;

  const [revision, setRevision] = useState(0);
  const [menu, setMenu] = useState("");
  const [menuIndex, setMenuIndex] = useState(1);
  const [categoryIndex, setCategoryIndex] = useState(1);
  const [itemIndex, setItemIndex] = useState(1);
  const [tab, setTab] = useState<"categories" | "items">("items");
  const [search, setSearch] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const options = useLoad<{ data: MenuOptions }>(
    `${base}/menu-workspace/options`,
    revision,
  );

  const stats = useLoad<{ data: MenuStatistics }>(
    `${base}/menu-workspace/statistics`,
    revision,
  );

  const config = options.data?.data;

  const can = (permission: string) =>
    config?.permissions[`menus.${permission}`] === true;

  const menus = useLoad<unknown>(
    `${base}/menus?page=${menuIndex}`,
    revision,
  );

  const menuList = menuPage<MenuRecord>(menus.data);

  const chosen = menuList.data.find(
    (record) => record.public_id === menu,
  );

  const menuPath = `${base}/menus/${menu}`;

  const categories = useLoad<unknown>(
    chosen && can("categories.view")
      ? `${menuPath}/categories?page=${categoryIndex}`
      : null,
    revision,
  );

  const categoryList = menuPage<MenuRecord>(categories.data);

  const stations = useLoad<unknown>(
    `${base}/menu-workspace/stations`,
    revision,
  );

  const stationList = menuPage<MenuRecord>(stations.data);

  const parameters = new URLSearchParams({
    page: String(itemIndex),
  });

  if (search) parameters.set("search", search);

  const items = useLoad<unknown>(
    chosen && can("items.view")
      ? `${menuPath}/items?${parameters}`
      : null,
    revision,
  );

  const itemList = menuPage<MenuItem>(items.data);

  function refresh() {
    setRevision((value) => value + 1);
  }

  async function save(
    path: string,
    method: string,
    data?: object,
  ) {
    await menuRequest(path, method, data);

    setDialog(null);
    setNotice("Changes saved successfully.");
    setError("");
    refresh();
  }

  async function action(
    path: string,
    method: string,
    data?: object,
    confirmation?: string,
  ) {
    if (busy) return;

    if (confirmation && !window.confirm(confirmation)) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await save(path, method, data);
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  }

  function endpoint(
    actionName: string,
    method: string,
    extra: Record<string, string> = {},
  ) {
    return menuEndpoint(
      "MenuManagementController",
      actionName,
      { hotel, outlet, menu, ...extra },
      method,
    );
  }

  return (
    <div className="space-y-5">
      <Feedback error={
        error ||
        options.error ||
        stats.error ||
        menus.error ||
        categories.error ||
        stations.error ||
        items.error
      } />

      {notice && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          <CheckCircle2 size={18} />
          {notice}
        </p>
      )}

      {options.loading && <Loading />}

      {config && (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[
              ["Total menus", stats.data?.data.total_menus],
              ["Published", stats.data?.data.published_menus],
              ["Menu items", stats.data?.data.total_items],
              ["Sold out", stats.data?.data.sold_out_items],
            ].map(([label, value]) => (
              <div key={String(label)} className={card}>
                <p className="text-sm text-slate-500">{label}</p>

                <p className="mt-3 text-3xl font-bold text-[#575bd5]">
                  {value ?? "—"}
                </p>
              </div>
            ))}
          </div>

          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">
                Restaurant menus
              </h2>

              <div className="flex gap-2">
                {can("create") && (
                  <button
                    className={primary}
                    onClick={() => setDialog({ type: "menu" })}
                  >
                    <Plus size={17} />
                    Create menu
                  </button>
                )}

                <button
                  className={button}
                  onClick={refresh}
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>
            </div>

            {menus.loading && <Loading />}

            {!menus.loading && menuList.data.length === 0 && (
              <div className="py-10 text-center text-slate-500">
                <BookOpen
                  className="mx-auto text-slate-300"
                  size={40}
                />
                <p className="mt-3 text-sm">
                  No menus created yet.
                </p>
              </div>
            )}

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {menuList.data.map((record) => (
                <article
                  key={record.public_id}
                  className={`rounded-xl border p-4 ${
                    menu === record.public_id
                      ? "border-[#575bd5] bg-indigo-50"
                      : "border-slate-200"
                  }`}
                >
                  <button
                    className="w-full text-left"
                    onClick={() => {
                      setMenu(record.public_id);
                      setCategoryIndex(1);
                      setItemIndex(1);
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <BookOpen
                        size={24}
                        className="text-[#575bd5]"
                      />

                      <div>
                        <h3 className="font-semibold">
                          {record.name}
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          {title(record.type ?? "general")}
                          {" · "}
                          {title(record.status)}
                        </p>
                      </div>
                    </div>
                  </button>
                </article>
              ))}
            </div>

            <Pager
              page={menuIndex}
              last={menuList.last_page}
              change={(value) => {
                setMenu("");
                setMenuIndex(value);
              }}
            />
          </section>

          {chosen && (
            <section className={card}>
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">
                    {chosen.name}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {title(chosen.status)}
                    {" · "}
                    {config.currency}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {can("update") && (
                    <button
                      className={button}
                      onClick={() =>
                        setDialog({
                          type: "menu",
                          record: chosen,
                        })
                      }
                    >
                      <Pencil size={16} />
                      Edit menu
                    </button>
                  )}

                  {chosen.status !== "published" && can("publish") && (
                    <button
                      className={primary}
                      disabled={busy}
                      onClick={() => void action(
                        endpoint("publish", "POST"),
                        "POST",
                        {},
                        "Publish this menu for customers?",
                      )}
                    >
                      Publish
                    </button>
                  )}

                  {chosen.status === "published" && can("unpublish") && (
                    <button
                      className={button}
                      disabled={busy}
                      onClick={() => void action(
                        endpoint("unpublish", "POST"),
                        "POST",
                        {},
                        "Unpublish this menu?",
                      )}
                    >
                      Unpublish
                    </button>
                  )}

                  {can("archive") && (
                    <button
                      className={`${button} text-red-600`}
                      disabled={busy}
                      onClick={() => void action(
                        menuPath,
                        "DELETE",
                        {},
                        "Archive this menu?",
                      )}
                    >
                      <Archive size={16} />
                      Archive
                    </button>
                  )}
                </div>
              </div>

              <div className="my-5 flex gap-2 border-b border-slate-100 pb-4">
                {can("categories.view") && (
                  <button
                    className={tab === "categories" ? primary : button}
                    onClick={() => setTab("categories")}
                  >
                    Categories
                  </button>
                )}

                {can("items.view") && (
                  <button
                    className={tab === "items" ? primary : button}
                    onClick={() => setTab("items")}
                  >
                    Menu items
                  </button>
                )}
              </div>

              {tab === "categories" && can("categories.view") && (
                <div className="space-y-3">
                  {can("categories.create") && (
                    <button
                      className={primary}
                      onClick={() => setDialog({ type: "category" })}
                    >
                      <Plus size={16} />
                      Add category
                    </button>
                  )}

                  {categories.loading && <Loading />}

                  {categoryList.data.map((record) => (
                    <article
                      key={record.public_id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                    >
                      <div>
                        <h3 className="font-semibold">
                          {record.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {title(record.status)}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        {can("categories.update") && (
                          <button
                            className={button}
                            onClick={() => setDialog({
                              type: "category",
                              record,
                            })}
                          >
                            Edit
                          </button>
                        )}

                        {can("categories.archive") && (
                          <button
                            className={`${button} text-red-600`}
                            disabled={busy}
                            onClick={() => void action(
                              `${menuPath}/categories/${record.public_id}`,
                              "DELETE",
                              {},
                              "Archive this category?",
                            )}
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </article>
                  ))}

                  <Pager
                    page={categoryIndex}
                    last={categoryList.last_page}
                    change={setCategoryIndex}
                  />
                </div>
              )}

              {tab === "items" && can("items.view") && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {can("items.create") &&
                      can("items.price.update") && (
                        <button
                          className={primary}
                          onClick={() => setDialog({ type: "item" })}
                        >
                          <Plus size={16} />
                          Add product
                        </button>
                      )}

                    <form
                      className="flex min-w-[180px] flex-1 gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        setSearch(searchDraft);
                        setItemIndex(1);
                      }}
                    >
                      <input
                        className={input}
                        value={searchDraft}
                        maxLength={150}
                        onChange={(event) =>
                          setSearchDraft(event.target.value)
                        }
                        placeholder="Search products..."
                      />

                      <button className={button}>
                        Search
                      </button>
                    </form>
                  </div>

                  {!items.loading && itemList.data.length === 0 && (
                    <p className="py-8 text-center text-sm text-slate-500">
                      No menu items found. Create a category and preparation station before adding products.
                    </p>
                  )}

                  {items.loading && <Loading />}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                    {itemList.data.map((item) => (
                      <article
                        key={item.public_id}
                        className="space-y-3 rounded-xl border border-slate-200 p-4"
                      >
                        <ProductImage
                          key={`${item.public_id}:${revision}`}
                          src={`/api/menu/${menuPath}/items/${item.public_id}/images/cover/preview`}
                          name={item.name}
                        />

                        <div className="flex items-start gap-3">
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold">
                              {item.name}
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                              {item.category?.name ?? title(item.item_type)}
                            </p>

                            <p className="mt-2 font-bold text-[#575bd5]">
                              {Number(item.price).toLocaleString()}
                              {" "}
                              {config.currency}
                            </p>
                          </div>
                        </div>

                        <p className="text-sm text-slate-500">
                          {item.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-full bg-slate-100 px-3 py-1">
                            {title(item.status)}
                          </span>

                          <span className={`rounded-full px-3 py-1 ${
                            item.availability_status === "available"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}>
                            {title(item.availability_status)}
                          </span>
                        </div>

                        {can("items.availability.update") && (
                          <select
                            className={input}
                            value={item.availability_status}
                            disabled={busy}
                            onChange={(event) => void action(
                              `${menuPath}/items/${item.public_id}/availability`,
                              "PATCH",
                              {
                                availability_status: event.target.value,
                              },
                            )}
                          >
                            {config.configuration.availability_statuses.map((value) => (
                              <option key={value} value={value}>
                                {title(value)}
                              </option>
                            ))}
                          </select>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {can("items.update") && (
                            <button
                              className={button}
                              onClick={() => setDialog({
                                type: "item",
                                item,
                              })}
                            >
                              <Pencil size={15} />
                              Edit
                            </button>
                          )}

                          {can("items.price.update") && (
                            <button
                              className={button}
                              onClick={() => setDialog({
                                type: "price",
                                item,
                              })}
                            >
                              Change price
                            </button>
                          )}

                          {can("images.manage") && (
                            <button
                              className={button}
                              onClick={() => setDialog({
                                type: "images",
                                item,
                              })}
                            >
                              <ImagePlus size={16} />
                              Images
                            </button>
                          )}

                          {can("items.archive") && (
                            <button
                              className={`${button} text-red-600`}
                              disabled={busy}
                              onClick={() => void action(
                                `${menuPath}/items/${item.public_id}`,
                                "DELETE",
                                {},
                                "Archive this product?",
                              )}
                            >
                              Archive
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>

                  <Pager
                    page={itemIndex}
                    last={itemList.last_page}
                    change={setItemIndex}
                  />
                </div>
              )}
            </section>
          )}

          {dialog && (
            <Modal
              heading={
                dialog.type === "images"
                  ? `Product images — ${dialog.item.name}`
                  : dialog.type === "price"
                    ? `Change price — ${dialog.item.name}`
                    : dialog.type === "item"
                      ? "Menu product"
                      : title(dialog.type)
              }
              close={() => {
                if (dialog.type === "images") refresh();
                setDialog(null);
              }}
            >
              {dialog.type === "menu" && (
                <RecordForm
                  kind="menu"
                  options={config}
                  record={dialog.record}
                  save={(data) => save(
                    dialog.record
                      ? `${base}/menus/${dialog.record.public_id}`
                      : `${base}/menus`,
                    dialog.record ? "PATCH" : "POST",
                    data,
                  )}
                />
              )}

              {dialog.type === "category" && (
                <RecordForm
                  kind="category"
                  options={config}
                  record={dialog.record}
                  save={(data) => save(
                    dialog.record
                      ? `${menuPath}/categories/${dialog.record.public_id}`
                      : `${menuPath}/categories`,
                    dialog.record ? "PATCH" : "POST",
                    data,
                  )}
                />
              )}

              {dialog.type === "item" && (
                <ItemForm
                  options={config}
                  categories={categoryList.data}
                  stations={stationList.data}
                  item={dialog.item}
                  save={(data) => save(
                    dialog.item
                      ? `${menuPath}/items/${dialog.item.public_id}`
                      : `${menuPath}/items`,
                    dialog.item ? "PATCH" : "POST",
                    data,
                  )}
                />
              )}

              {dialog.type === "price" && (
                <PriceForm
                  item={dialog.item}
                  currency={config.currency}
                  save={(data) => save(
                    `${menuPath}/items/${dialog.item.public_id}/price`,
                    "PATCH",
                    data,
                  )}
                />
              )}

              {dialog.type === "images" && (
                <ImageManager
                  options={config}
                  parameters={{
                    hotel,
                    outlet,
                    menu,
                    item: dialog.item.public_id,
                  }}
                />
              )}
            </Modal>
          )}
        </>
      )}
    </div>
  );
}

function OutletSelection({ hotel }: { hotel: string }) {
  const [outlet, setOutlet] = useState("");
  const [page, setPage] = useState(1);

  const outlets = useLoad<unknown>(
    `hotels/${hotel}/menu-workspace/outlets?page=${page}`,
  );

  const records = menuPage<MenuRecord>(outlets.data);

  return (
    <div className="space-y-5">
      <section className={card}>
        <Field label="Outlet workspace">
          <div className="flex items-center gap-3">
            <Store size={20} className="text-[#575bd5]" />

            <select
              className={input}
              value={outlet}
              onChange={(event) => setOutlet(event.target.value)}
            >
              <option value="">Select restaurant or bar</option>

              {records.data.map((record) => (
                <option
                  key={record.public_id}
                  value={record.public_id}
                >
                  {record.name}
                </option>
              ))}
            </select>
          </div>
        </Field>

        <Feedback error={outlets.error} />

        <Pager
          page={page}
          last={records.last_page}
          change={(value) => {
            setOutlet("");
            setPage(value);
          }}
        />
      </section>

      {outlet && (
        <Workspace
          key={`${hotel}:${outlet}`}
          hotel={hotel}
          outlet={outlet}
        />
      )}
    </div>
  );
}

export default function MenuManagement() {
  const [hotel, setHotel] = useState("");
  const [page, setPage] = useState(1);

  const hotels = useData<Page<RecordRow>>(
    query("auth/hotels", { page }),
  );

  const selected =
    hotel || hotels.data?.selected_hotel || "";

  const property = hotels.data?.data.find(
    (record) => record.id === selected,
  );

  return (
    <div className="space-y-5 pb-10">
      <header className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#575bd5]">
            Restaurant setup
          </p>

          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
            Digital Menu Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage menus, categories, products and pricing.
          </p>
        </div>

        <span className="rounded-2xl bg-indigo-50 p-4 text-[#575bd5]">
          <UtensilsCrossed size={30} />
        </span>
      </header>

      <section className={card}>
        <Field label="Property workspace">
          <div className="flex items-center gap-3">
            <Building2
              size={20}
              className="text-[#575bd5]"
            />

            <select
              className={input}
              value={property?.id ?? ""}
              onChange={(event) => setHotel(event.target.value)}
            >
              <option value="">Select property</option>

              {hotels.data?.data.map((record) => (
                <option key={record.id} value={record.id}>
                  {record.name}
                </option>
              ))}
            </select>
          </div>
        </Field>

        <Pager
          page={page}
          last={hotels.data?.meta.last_page ?? 1}
          change={(value) => {
            setHotel("");
            setPage(value);
          }}
        />
      </section>

      {property && (
        <OutletSelection
          key={property.id}
          hotel={property.id}
        />
      )}

      {!property && (
        <section className={`${card} py-12 text-center`}>
          <BookOpen size={40} className="mx-auto text-slate-300" />

          <h3 className="mt-3 font-semibold">
            Select a property
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Choose your hotel to manage its digital menus.
          </p>
        </section>
      )}
    </div>
  );
}
