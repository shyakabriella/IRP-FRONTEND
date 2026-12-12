"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";

import {
  Settings,
  Building2,
  UtensilsCrossed,
  ChefHat,
  Wine,
  Bell,
  Receipt,
  Wallet,
  Package,
  Users,
  Calculator,
  ShieldCheck,
  Palette,
  Save,
  RefreshCw,
  RotateCcw,
  LockKeyhole,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  query,
  useData,
  type Page,
  type RecordRow,
} from "@/components/module01/client";

import {
  loadCategories,
  loadSettings,
  saveSettings,
  resetSettings,
  SettingsError,
} from "@/modules/settings/services/settings-api";

import type {
  SettingValue,
  SettingsValues,
  SettingsCategory,
  SettingsCategoryKey,
} from "@/types/settings";

const icons = {
  general: Settings,
  restaurant: UtensilsCrossed,
  kitchen: ChefHat,
  bar: Wine,
  notifications: Bell,
  billing: Receipt,
  payments: Wallet,
  inventory: Package,
  hr: Users,
  payroll: Calculator,
  security: ShieldCheck,
  branding: Palette,
};

const descriptions: Record<SettingsCategoryKey, string> = {
  general: "Regional preferences and general property configuration.",
  restaurant: "Restaurant operations and service preferences.",
  kitchen: "Kitchen preparation and ticket configuration.",
  bar: "Beverage preparation and bar operations.",
  notifications: "Operational notification preferences.",
  billing: "Billing, taxes and receipt preferences.",
  payments: "Payment processing configuration.",
  inventory: "Inventory management preferences.",
  hr: "Human resources configuration.",
  payroll: "Payroll processing preferences.",
  security: "Property security and access preferences.",
  branding: "Property identity and branding.",
};

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#575bd5] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#484cba] disabled:cursor-not-allowed disabled:opacity-50";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-500";

const card =
  "rounded-2xl border border-slate-200 bg-white p-4 sm:p-6";

function labelFor(key: string) {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    );
}

function sensitiveKey(key: string): boolean {
  return /password|secret|credential|private.?key|api.?key|access.?token|refresh.?token/i.test(key);
}

function containsSensitiveValue(
  value: SettingValue,
): boolean {
  if (Array.isArray(value)) {
    return value.some(containsSensitiveValue);
  }

  if (value && typeof value === "object") {
    return Object.entries(value).some(
      ([key, item]) =>
        sensitiveKey(key) ||
        containsSensitiveValue(item),
    );
  }

  return false;
}

function editableSettings(
  values: SettingsValues,
): SettingsValues {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([key, value]) =>
        !sensitiveKey(key) &&
        !containsSensitiveValue(value),
    ),
  );
}

function Feedback({
  error,
  notice,
}: {
  error?: string;
  notice?: string;
}) {
  if (!error && !notice) return null;

  return (
    <div
      role={error ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
        error
          ? "border-red-100 bg-red-50 text-red-700"
          : "border-emerald-100 bg-emerald-50 text-emerald-700"
      }`}
    >
      {error ? (
        <AlertCircle size={18} className="shrink-0" />
      ) : (
        <CheckCircle2 size={18} className="shrink-0" />
      )}

      <span>{error || notice}</span>
    </div>
  );
}

export default function SettingsManagement() {
  const [hotelPage, setHotelPage] = useState(1);
  const [chosen, setChosen] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);

  const hotels = useData<Page<RecordRow>>(
    query("auth/hotels", { page: hotelPage }),
  );

  const hotel =
    chosen ??
    hotels.data?.selected_hotel ??
    "";

  function switchHotel(value: string) {
    if (busy) return;

    if (
      dirty &&
      !window.confirm("Discard unsaved settings changes?")
    ) {
      return;
    }

    setDirty(false);
    setChosen(value);
  }

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!dirty && !busy) return;

      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", beforeUnload);

    return () =>
      window.removeEventListener(
        "beforeunload",
        beforeUnload,
      );
  }, [dirty, busy]);

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#575bd5]">
            System administration
          </p>

          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Settings
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Configure your property and operational preferences.
          </p>
        </div>

        <div className="rounded-2xl bg-indigo-50 p-3 text-[#575bd5]">
          <Settings size={26} />
        </div>
      </div>

      <section className={card}>
        <div className="mb-3 flex items-center gap-2">
          <Building2
            size={20}
            className="text-[#575bd5]"
          />

          <h2 className="font-semibold text-slate-900">
            Property workspace
          </h2>
        </div>

        <Feedback error={hotels.error} />

        <select
          className={input}
          aria-label="Select settings property"
          disabled={busy}
          value={hotel}
          onChange={(event) =>
            switchHotel(event.target.value)
          }
        >
          <option value="">Select hotel</option>

          {hotel &&
            !hotels.data?.data.some(
              (row) => row.id === hotel,
            ) && (
              <option value={hotel}>
                Selected property
              </option>
            )}

          {hotels.data?.data.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </select>

        {!hotels.data && !hotels.error && (
          <p className="mt-3 text-sm text-slate-500">
            Loading available properties...
          </p>
        )}

        {hotels.data &&
          hotels.data.meta.last_page > 1 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">
                Page {hotels.data.meta.current_page}
                {" of "}
                {hotels.data.meta.last_page}
              </span>

              <div className="flex gap-2">
                <button
                  className={button}
                  disabled={hotelPage <= 1 || busy}
                  onClick={() =>
                    setHotelPage((page) => page - 1)
                  }
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <button
                  className={button}
                  disabled={
                    hotelPage >= hotels.data.meta.last_page ||
                    busy
                  }
                  onClick={() =>
                    setHotelPage((page) => page + 1)
                  }
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

        {hotels.data?.meta.total === 0 && (
          <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            No active properties are available. Register an
            organization and hotel before managing settings.
            <Link
              href="/hotels"
              className="ml-2 font-medium text-[#575bd5]"
            >
              Open hotels
            </Link>
          </div>
        )}
      </section>

      {hotel ? (
        <SettingsWorkspace
          key={hotel}
          hotel={hotel}
          dirty={dirty}
          busy={busy}
          setDirty={setDirty}
          setBusy={setBusy}
        />
      ) : (
        <section className={`${card} py-14 text-center`}>
          <Settings
            size={42}
            className="mx-auto text-[#575bd5]"
          />

          <h2 className="mt-4 font-semibold text-slate-900">
            Select a property
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Each property has its own independent settings.
          </p>
        </section>
      )}
    </div>
  );
}

function SettingsWorkspace({
  hotel,
  dirty,
  busy,
  setDirty,
  setBusy,
}: {
  hotel: string;
  dirty: boolean;
  busy: boolean;
  setDirty: (value: boolean) => void;
  setBusy: (value: boolean) => void;
}) {
  const [selected, setSelected] =
    useState<SettingsCategoryKey | null>(null);

  const [revision, setRevision] = useState(0);

  const [result, setResult] = useState<{
    revision: number;
    categories?: SettingsCategory[];
    error?: string;
  }>({ revision: -1 });

  useEffect(() => {
    const controller = new AbortController();

    loadCategories(hotel, controller.signal).then(
      (categories) => {
        if (!controller.signal.aborted) {
          setResult({ revision, categories });
        }
      },
      (cause) => {
        if (!controller.signal.aborted) {
          setResult({
            revision,
            error:
              cause instanceof Error
                ? cause.message
                : "Unable to load settings categories.",
          });
        }
      },
    );

    return () => controller.abort();
  }, [hotel, revision]);

  const categories =
    result.revision === revision
      ? result.categories
      : undefined;

  const category =
    categories?.find((item) => item.key === selected) ??
    categories?.[0];

  function choose(value: SettingsCategoryKey) {
    if (busy || value === category?.key) return;

    if (
      dirty &&
      !window.confirm("Discard unsaved settings changes?")
    ) {
      return;
    }

    setDirty(false);
    setSelected(value);
  }

  if (result.revision !== revision) {
    return (
      <section className={`${card} flex items-center gap-2`}>
        <LoaderCircle
          size={18}
          className="animate-spin text-[#575bd5]"
        />
        Loading settings categories...
      </section>
    );
  }

  if (result.error) {
    return (
      <section className={`${card} space-y-3`}>
        <Feedback error={result.error} />

        <button
          className={button}
          onClick={() =>
            setRevision((value) => value + 1)
          }
        >
          <RefreshCw size={16} />
          Retry
        </button>
      </section>
    );
  }

  if (!category || !categories?.length) {
    return (
      <section className={card}>
        <LockKeyhole
          size={24}
          className="mb-3 text-slate-400"
        />

        <h2 className="font-semibold">
          No settings available
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Your role does not have access to configuration
          categories in this property.
        </p>
      </section>
    );
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[245px_minmax(0,1fr)]">
      <aside className={card}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Categories
          </h2>

          <span className="text-xs text-slate-500">
            {categories.length}
          </span>
        </div>

        <nav
          aria-label="Settings categories"
          className="mt-4 grid gap-1 sm:grid-cols-2 lg:grid-cols-1"
        >
          {categories.map((item) => {
            const Icon = icons[item.key] || Settings;
            const active = category.key === item.key;

            return (
              <button
                key={item.key}
                type="button"
                disabled={busy}
                aria-current={active ? "page" : undefined}
                onClick={() => choose(item.key)}
                className={`flex items-center gap-2 rounded-xl px-3 py-3 text-left text-sm transition ${
                  active
                    ? "bg-indigo-50 font-semibold text-[#575bd5]"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={18} className="shrink-0" />

                <span className="flex-1">
                  {labelFor(item.name)}
                </span>

                {!item.can_update && (
                  <LockKeyhole
                    size={13}
                    className="shrink-0"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      <CategoryEditor
        key={`${hotel}:${category.key}`}
        hotel={hotel}
        category={category}
        busy={busy}
        setDirty={setDirty}
        setBusy={setBusy}
      />
    </div>
  );
}

function CategoryEditor({
  hotel,
  category,
  busy,
  setDirty,
  setBusy,
}: {
  hotel: string;
  category: SettingsCategory;
  busy: boolean;
  setDirty: (value: boolean) => void;
  setBusy: (value: boolean) => void;
}) {
  const [revision, setRevision] = useState(0);

  const [result, setResult] = useState<{
    revision: number;
    values?: SettingsValues;
    error?: string;
  }>({ revision: -1 });

  const [changes, setChanges] =
    useState<SettingsValues>({});

  const [invalidFields, setInvalidFields] =
    useState<Record<string, boolean>>({});

  const [errors, setErrors] =
    useState<Record<string, string[]>>({});

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    loadSettings(
      hotel,
      category.key,
      controller.signal,
    ).then(
      (values) => {
        if (!controller.signal.aborted) {
          setResult({
            revision,
            values: editableSettings(values),
          });
        }
      },
      (cause) => {
        if (!controller.signal.aborted) {
          setResult({
            revision,
            error:
              cause instanceof Error
                ? cause.message
                : "Unable to load configuration.",
          });
        }
      },
    );

    return () => controller.abort();
  }, [hotel, category.key, revision]);

  const values =
    result.revision === revision
      ? result.values
      : undefined;

  const entries = Object.entries(values ?? {});
  const changeCount = Object.keys(changes).length;

  const invalid =
    Object.values(invalidFields).some(Boolean);

  function update(
    key: string,
    value: SettingValue,
  ) {
    if (!category.can_update || busy) return;

    const next = { ...changes };

    if (
      JSON.stringify(value) ===
      JSON.stringify(values?.[key])
    ) {
      delete next[key];
    } else {
      next[key] = value;
    }

    setChanges(next);

    setDirty(
      Object.keys(next).length > 0 ||
      Object.entries(invalidFields).some(
        ([field, state]) => field !== key && state,
      ),
    );

    setNotice("");
  }

  function markInvalid(key: string, value: boolean) {
    const next = {
      ...invalidFields,
      [key]: value,
    };

    setInvalidFields(next);

    setDirty(
      Object.keys(changes).length > 0 ||
      Object.values(next).some(Boolean),
    );
  }

  function clearChanges() {
    setChanges({});
    setInvalidFields({});
    setErrors({});
    setError("");
    setDirty(false);
  }

  function refresh() {
    setRevision((value) => value + 1);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      busy ||
      !category.can_update ||
      !changeCount ||
      invalid
    ) {
      return;
    }

    if (changeCount > 50) {
      setError(
        "Save a maximum of 50 changed settings at a time.",
      );

      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    setErrors({});

    try {
      await saveSettings(
        hotel,
        category.key,
        changes,
      );

      clearChanges();
      setNotice("Settings saved successfully.");
      refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to save settings.",
      );

      if (cause instanceof SettingsError) {
        setErrors(cause.fields);
      }
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (!category.can_update || busy) return;

    if (!window.confirm(
      `Reset all ${category.name} settings to system defaults? This will replace the saved configuration for this property and discard unsaved changes.`,
    )) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await resetSettings(hotel, category.key);

      clearChanges();
      setNotice("Category reset to system defaults.");
      refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to reset settings.",
      );
    } finally {
      setBusy(false);
    }
  }

  const Icon = icons[category.key] || Settings;

  return (
    <section className={`${card} space-y-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-indigo-50 p-3 text-[#575bd5]">
            <Icon size={24} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {labelFor(category.name)}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {descriptions[category.key]}
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            category.can_update
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          {category.can_update
            ? "Editable"
            : "Read only"}
        </span>
      </div>

      <Feedback
        error={error || (
          result.revision === revision
            ? result.error
            : undefined
        )}
        notice={notice}
      />

      {!values &&
        result.revision !== revision && (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
            <LoaderCircle
              className="animate-spin"
              size={20}
            />
            Loading configuration...
          </div>
        )}

      {!values &&
        result.revision === revision &&
        result.error && (
          <button className={button} onClick={refresh}>
            <RefreshCw size={16} />
            Retry
          </button>
        )}

      {values && (
        <form
          method="post"
          onSubmit={submit}
          className="space-y-5"
        >
          {!category.can_update && (
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
              <LockKeyhole size={16} />
              Your role has read-only access to this category.
            </div>
          )}

          {entries.length === 0 && (
            <p className="py-8 text-sm text-slate-500">
              No editable configuration values are available.
            </p>
          )}

          <fieldset
            disabled={!category.can_update || busy}
            className="grid gap-4"
          >
            {entries.map(([key, original]) => (
              <SettingField
                key={`${revision}:${key}`}
                name={key}
                value={
                  Object.prototype.hasOwnProperty.call(
                    changes,
                    key,
                  )
                    ? changes[key]
                    : original
                }
                changed={Object.prototype.hasOwnProperty.call(
                  changes,
                  key,
                )}
                disabled={!category.can_update || busy}
                errors={
                  errors[`settings.${key}`] ??
                  errors[key] ??
                  []
                }
                update={(value) => update(key, value)}
                invalid={(value) =>
                  markInvalid(key, value)
                }
              />
            ))}
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={() => {
                  if (
                    (changeCount > 0 || invalid) &&
                    !window.confirm(
                      "Discard unsaved changes?",
                    )
                  ) return;

                  clearChanges();
                  setNotice("");
                  refresh();
                }}
              >
                <RefreshCw size={16} />
                Refresh
              </button>

              {category.can_update && (
                <button
                  type="button"
                  disabled={busy}
                  className={`${button} text-red-700`}
                  onClick={reset}
                >
                  <RotateCcw size={16} />
                  Reset defaults
                </button>
              )}
            </div>

            {category.can_update && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-slate-500">
                  {changeCount
                    ? `${changeCount} unsaved changes`
                    : "All changes saved"}
                </span>

                <button
                  type="submit"
                  className={primary}
                  disabled={
                    busy ||
                    !changeCount ||
                    invalid
                  }
                >
                  {busy ? (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={17} />
                  )}

                  {busy ? "Saving..." : "Save changes"}
                </button>
              </div>
            )}
          </div>
        </form>
      )}
    </section>
  );
}

function SettingField({
  name,
  value,
  changed,
  disabled,
  errors,
  update,
  invalid,
}: {
  name: string;
  value: SettingValue;
  changed: boolean;
  disabled: boolean;
  errors: string[];
  update: (value: SettingValue) => void;
  invalid: (value: boolean) => void;
}) {
  const [raw, setRaw] = useState(
    typeof value === "object" && value !== null
      ? JSON.stringify(value, null, 2)
      : String(value ?? ""),
  );

  const [localError, setLocalError] = useState("");

  const id = `setting-${name.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

  const structured =
    value === null ||
    typeof value === "object";

  function editStructured(text: string) {
    setRaw(text);

    try {
      const parsed = JSON.parse(text);

      if (
        value !== null &&
        (
          parsed === null ||
          typeof parsed !== "object" ||
          Array.isArray(value) !== Array.isArray(parsed)
        )
      ) {
        throw new Error("Incorrect value type.");
      }

      if (
        value === null &&
        parsed !== null &&
        typeof parsed !== "string"
      ) {
        throw new Error("Use a string or null.");
      }

      if (
        containsSensitiveValue(parsed as SettingValue)
      ) {
        throw new Error("Protected fields are not supported.");
      }

      setLocalError("");
      invalid(false);
      update(parsed as SettingValue);
    } catch {
      setLocalError("Enter a valid JSON value.");
      invalid(true);
    }
  }

  return (
    <div
      className={`rounded-xl border p-4 ${
        changed
          ? "border-indigo-200 bg-indigo-50/30"
          : "border-slate-200"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-sm font-semibold text-slate-800"
        >
          {labelFor(name)}
        </label>

        {changed && (
          <span className="text-xs font-medium text-[#575bd5]">
            Modified
          </span>
        )}
      </div>

      {typeof value === "boolean" ? (
        <label className="flex cursor-pointer items-center gap-3">
          <input
            id={id}
            type="checkbox"
            className="peer sr-only"
            checked={value}
            disabled={disabled}
            onChange={(event) =>
              update(event.target.checked)
            }
          />

          <span className="relative h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-[#575bd5] peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-300 peer-disabled:opacity-50">
            <span
              className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
                value ? "left-6" : "left-1"
              }`}
            />
          </span>

          <span className="text-sm text-slate-600">
            {value ? "Enabled" : "Disabled"}
          </span>
        </label>
      ) : typeof value === "number" ? (
        <input
          id={id}
          className={input}
          type="number"
          step="any"
          value={raw}
          disabled={disabled}
          onChange={(event) => {
            const text = event.target.value;
            setRaw(text);

            const number = Number(text);

            if (
              !text.trim() ||
              !Number.isFinite(number)
            ) {
              setLocalError("Enter a valid number.");
              invalid(true);
              return;
            }

            setLocalError("");
            invalid(false);
            update(number);
          }}
        />
      ) : structured ? (
        <div className="space-y-2">
          <textarea
            id={id}
            className={`${input} font-mono`}
            rows={5}
            value={value === null && raw === "" ? "null" : raw}
            disabled={disabled}
            onChange={(event) =>
              editStructured(event.target.value)
            }
          />

          <p className="text-xs text-slate-500">
            Structured configuration. Preserve its JSON format.
          </p>
        </div>
      ) : (
        <input
          id={id}
          type="text"
          className={input}
          value={String(value)}
          disabled={disabled}
          maxLength={10000}
          onChange={(event) =>
            update(event.target.value)
          }
        />
      )}

      {localError && (
        <p role="alert" className="mt-2 text-xs text-red-700">
          {localError}
        </p>
      )}

      {errors.map((message, index) => (
        <p
          key={index}
          role="alert"
          className="mt-2 text-xs text-red-700"
        >
          {message}
        </p>
      ))}
    </div>
  );
}
