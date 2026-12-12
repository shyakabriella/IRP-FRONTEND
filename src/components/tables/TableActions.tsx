"use client";

import {
  useState,
  useRef,
  type FormEvent,
} from "react";

import {
  Plus,
  Pencil,
  RefreshCw,
  Save,
  X,
  Armchair,
  Users,
  LayoutGrid,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import Link from "next/link";

import {
  tableRequest,
  tableName,
  tableCapacity,
} from "@/modules/tables/services/table-api";

import type {
  OutletTable,
  TableOptions,
} from "@/types/tables";

type Mode = "create" | "edit" | "status";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#575bd5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#484cba] disabled:opacity-50";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100";

const label =
  "grid gap-2 text-sm font-medium text-slate-700";

function TableShape({ shape }: { shape: string }) {
  return (
    <svg
      viewBox="0 0 100 76"
      className="h-16 w-20 text-[#575bd5]"
      aria-hidden="true"
    >
      {shape === "round" ? (
        <circle
          cx="50"
          cy="38"
          r="23"
          fill="currentColor"
          fillOpacity=".12"
          stroke="currentColor"
          strokeWidth="2"
        />
      ) : shape === "oval" ? (
        <ellipse
          cx="50"
          cy="38"
          rx="36"
          ry="21"
          fill="currentColor"
          fillOpacity=".12"
          stroke="currentColor"
          strokeWidth="2"
        />
      ) : shape === "rectangle" ? (
        <rect
          x="10"
          y="19"
          width="80"
          height="38"
          rx="5"
          fill="currentColor"
          fillOpacity=".12"
          stroke="currentColor"
          strokeWidth="2"
        />
      ) : shape === "square" ? (
        <rect
          x="26"
          y="14"
          width="48"
          height="48"
          rx="5"
          fill="currentColor"
          fillOpacity=".12"
          stroke="currentColor"
          strokeWidth="2"
        />
      ) : (
        <path
          d="M12 15 H88 V40 H60 V62 H12 Z"
          fill="currentColor"
          fillOpacity=".12"
          stroke="currentColor"
          strokeWidth="2"
        />
      )}

      <rect
        x="42"
        y="3"
        width="16"
        height="6"
        rx="2"
        fill="#94a3b8"
      />

      <rect
        x="42"
        y="67"
        width="16"
        height="6"
        rx="2"
        fill="#94a3b8"
      />
    </svg>
  );
}

export default function TableActions({
  base,
  options,
  tables,
  changed,
}: {
  base: string;
  options: TableOptions;
  tables: OutletTable[];
  changed: () => void;
}) {
  const [mode, setMode] = useState<Mode | null>(null);

  const [selected, setSelected] = useState("");

  const [name, setName] = useState("");

  const [capacity, setCapacity] = useState("4");

  const [shape, setShape] = useState("square");

  const [area, setArea] = useState("__keep__");

  const [qrOrdering, setQrOrdering] = useState(true);

  const [serviceStatus, setServiceStatus] = useState("");

  const [reason, setReason] = useState("");

  const [busy, setBusy] = useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const requestVersion = useRef(0);

  const generatedCode = useRef("");

  const config = options.configuration;

  const can = (permission: string) =>
    options.permissions[permission] === true;

  const [selectedTable, setSelectedTable] =
    useState<OutletTable | null>(null);

  const transitions = selectedTable?.service_status
    ? config.service_transitions[
        selectedTable.service_status
      ] ?? []
    : [];

  function resetFields() {
    requestVersion.current += 1;

    setSelected("");
    setSelectedTable(null);
    setName("");
    setCapacity(
      String(
        Math.min(
          config.maximum_capacity,
          Math.max(config.minimum_capacity, 4),
        ),
      ),
    );

    setShape(
      config.shapes.square
        ? "square"
        : Object.keys(config.shapes)[0] ?? "",
    );

    setArea("__keep__");
    setQrOrdering(true);
    setServiceStatus("");
    setReason("");
    setLoading(false);
    setError("");
  }

  function open(action: Mode) {
    if (busy) return;

    if (
      mode &&
      !window.confirm("Discard the current form?")
    ) return;

    resetFields();

    setMode(action);
    setNotice("");

    if (action === "create") {
      generatedCode.current =
        "TBL-" +
        crypto.randomUUID()
          .replaceAll("-", "")
          .slice(0, 16)
          .toUpperCase();
    }
  }

  function cancel() {
    if (busy) return;

    resetFields();
    setMode(null);
  }

  async function loadTable(id: string) {
    const version = ++requestVersion.current;

    setSelected(id);
    setSelectedTable(null);
    setError("");
    setServiceStatus("");
    setArea("__keep__");

    if (!id) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const response = await tableRequest<{
        data: OutletTable;
      }>(`${base}/tables/${id}`);

      if (version !== requestVersion.current) {
        return;
      }

      const table = response.data;

      setSelectedTable(table);
      setName(String(table.name ?? ""));
      setCapacity(String(tableCapacity(table) ?? 4));
      setShape(String(table.shape ?? "square"));

      setQrOrdering(
        table.qr_ordering_enabled === true,
      );

    } catch (cause) {
      if (version !== requestVersion.current) {
        return;
      }

      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to load table information.",
      );

    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
      }
    }
  }

  async function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!mode || busy || loading) return;

    const permission =
      mode === "create"
        ? "tables.create"
        : mode === "edit"
          ? "tables.update"
          : "tables.status.update";

    if (!can(permission)) {
      setError("You are not authorized for this operation.");
      return;
    }

    if (mode !== "create" && !selectedTable) {
      setError("Please select a table.");
      return;
    }

    const seats = Number(capacity);

    if (mode !== "status") {
      if (!name.trim()) {
        setError("Please enter the table name.");
        return;
      }

      if (
        !Number.isInteger(seats) ||
        seats < config.minimum_capacity ||
        seats > config.maximum_capacity
      ) {
        setError(
          `Capacity must be between ${config.minimum_capacity} and ${config.maximum_capacity}.`,
        );

        return;
      }

      if (!Object.hasOwn(config.shapes, shape)) {
        setError("Please select a valid table shape.");
        return;
      }
    }

    if (
      mode === "status" &&
      (
        !transitions.includes(serviceStatus) ||
        selectedTable?.status !== "active"
      )
    ) {
      setError("This service-status change is not allowed.");
      return;
    }

    let path = `${base}/tables`;
    let method = "POST";

    let data: Record<string, unknown>;

    if (mode === "status") {
      path += `/${selected}/status`;
      method = "PATCH";

      data = {
        service_status: serviceStatus,
        reason: reason.trim() || null,
      };

    } else {
      data = {
        name: name.trim(),
        capacity: seats,
        shape,
        qr_ordering_enabled: qrOrdering,
      };

      if (mode === "create") {
        data.code = generatedCode.current;
      } else {
        path += `/${selected}`;
        method = "PATCH";
      }

      
      if (area !== "__keep__") {
        data.service_area_public_id = area;
      }

    }

    if (!window.confirm(
      mode === "create"
        ? `Register ${name.trim()}?`
        : "Confirm table update?",
    )) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await tableRequest(path, method, data);

      setNotice(
        mode === "create"
          ? `${name.trim()} registered successfully.`
          : "Table updated successfully.",
      );

      resetFields();
      setMode(null);
      changed();

    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to save table.",
      );

    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Table administration
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Register and manage tables for {options.outlet.name}.
          </p>
        </div>

        <div className="rounded-xl bg-indigo-50 p-3 text-[#575bd5]">
          <Armchair size={24} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">

        {can("tables.create") && (
          <button
            type="button"
            className={primary}
            disabled={busy}
            onClick={() => open("create")}
          >
            <Plus size={17} />
            Add table
          </button>
        )}

        {can("tables.update") && (
          <button
            type="button"
            className={button}
            disabled={busy || !tables.length}
            onClick={() => open("edit")}
          >
            <Pencil size={17} />
            Edit table
          </button>
        )}

        {can("tables.status.update") && (
          <button
            type="button"
            className={button}
            disabled={busy || !tables.length}
            onClick={() => open("status")}
          >
            <RefreshCw size={17} />
            Change status
          </button>
        )}

      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          <CheckCircle2 size={18} />
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {mode && (
        <form
          method="post"
          onSubmit={submit}
          className="space-y-5 rounded-2xl border border-slate-200 p-4 sm:p-5"
        >

          <div className="flex items-center justify-between gap-3">

            <div>
              <h3 className="text-lg font-semibold">
                {mode === "create"
                  ? "Register table"
                  : mode === "edit"
                    ? "Edit table"
                    : "Change service status"}
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {options.hotel.name} · {options.outlet.name}
              </p>
            </div>

            <button
              type="button"
              className={button}
              disabled={busy}
              onClick={cancel}
              aria-label="Close form"
            >
              <X size={17} />
            </button>

          </div>

          <fieldset disabled={busy} className="space-y-5">

            {mode !== "create" && (
              <label className={label}>

                Select table *

                <select
                  className={input}
                  value={selected}
                  required
                  onChange={(event) => {
                    void loadTable(event.target.value);
                  }}
                >
                  <option value="">
                    Choose table
                  </option>

                  {tables.map((table) => (
                    <option
                      key={table.public_id}
                      value={table.public_id}
                    >
                      {tableName(table)}
                    </option>
                  ))}

                </select>

              </label>
            )}

            {loading && (
              <p className="flex items-center gap-2 text-sm text-slate-500">
                <LoaderCircle size={17} className="animate-spin" />
                Loading table information...
              </p>
            )}

            {(mode === "create" ||
              (mode === "edit" && selectedTable)) &&
              !loading && (
              <>

                <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs text-indigo-700">
                  {mode === "create"
                    ? "The table code will be generated automatically."
                    : `Table code: ${selectedTable?.code ?? "—"}`}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">

                  <label className={label}>
                    Table name *

                    <input
                      className={input}
                      placeholder="e.g. Table 01"
                      value={name}
                      maxLength={100}
                      required
                      onChange={(event) =>
                        setName(event.target.value)
                      }
                    />

                  </label>

                  <label className={label}>

                    <span className="flex items-center gap-2">
                      <Users size={16} />
                      Seating capacity *
                    </span>

                    <input
                      className={input}
                      type="number"
                      min={config.minimum_capacity}
                      max={config.maximum_capacity}
                      step={1}
                      value={capacity}
                      required
                      onChange={(event) =>
                        setCapacity(event.target.value)
                      }
                    />

                  </label>

                </div>

                <div className="space-y-2">

                  <label className={label}>

                    <span className="flex items-center gap-2">
                      <LayoutGrid size={16} />
                      Service area
                    </span>

                    <select
                      className={input}
                      value={area}
                      onChange={(event) =>
                        setArea(event.target.value)
                      }
                    >

                      <option value="__keep__">
                        {mode === "edit"
                          ? "Keep existing service area"
                          : "No service area"}
                      </option>

                      {options.areas.data
                        .filter((item) =>
                          item.status === "active"
                        )
                        .map((item) => (
                          <option
                            key={item.public_id}
                            value={item.public_id}
                          >
                            {item.name}
                          </option>
                        ))}

                    </select>

                  </label>

                  {options.areas.data.length === 0 && (
                    <p className="text-xs text-slate-500">
                      No service areas registered.
                      <Link
                        href="/outlets"
                        className="ml-1 font-medium text-[#575bd5]"
                      >
                        Manage service areas
                      </Link>
                    </p>
                  )}

                </div>

                <div>

                  <p className="mb-3 text-sm font-medium text-slate-700">
                    Table shape *
                  </p>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">

                    {Object.entries(config.shapes).map(
                      ([key, title]) => (

                        <button
                          type="button"
                          key={key}
                          aria-pressed={shape === key}
                          onClick={() => setShape(key)}
                          className={`relative flex flex-col items-center justify-center rounded-xl border-2 p-3 transition ${
                            shape === key
                              ? "border-[#575bd5] bg-indigo-50"
                              : "border-slate-200 bg-white hover:border-indigo-200"
                          }`}
                        >

                          {shape === key && (
                            <CheckCircle2
                              size={17}
                              className="absolute right-2 top-2 text-[#575bd5]"
                            />
                          )}

                          <TableShape shape={key} />

                          <span className="mt-2 text-sm font-medium">
                            {title}
                          </span>

                        </button>

                      ),
                    )}

                  </div>

                </div>

                <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">

                  <div>
                    <p className="text-sm font-semibold">
                      QR ordering
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Allow QR-based ordering when the service is enabled.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={qrOrdering}
                    onChange={(event) =>
                      setQrOrdering(event.target.checked)
                    }
                    className="h-5 w-5 accent-[#575bd5]"
                  />

                </label>

              </>
            )}

            {mode === "status" &&
              selectedTable &&
              !loading && (

              <div className="space-y-4">

                <div className="rounded-xl bg-slate-50 p-4">

                  <p className="font-semibold">
                    {tableName(selectedTable)}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Current status:{" "}
                    {config.service_statuses[
                      selectedTable.service_status ?? ""
                    ] ?? "Unknown"}
                  </p>

                </div>

                {selectedTable.status !== "active" && (
                  <p className="text-sm text-amber-700">
                    Activate this table before changing its service status.
                  </p>
                )}

                <label className={label}>

                  New service status *

                  <select
                    className={input}
                    value={serviceStatus}
                    required
                    disabled={selectedTable.status !== "active"}
                    onChange={(event) =>
                      setServiceStatus(event.target.value)
                    }
                  >

                    <option value="">
                      Choose next status
                    </option>

                    {transitions.map((status) => (
                      <option
                        key={status}
                        value={status}
                      >
                        {config.service_statuses[status] ?? status}
                      </option>
                    ))}

                  </select>

                </label>

                <label className={label}>

                  Reason (optional)

                  <textarea
                    className={input}
                    rows={3}
                    maxLength={1000}
                    value={reason}
                    placeholder="Reason for changing table status"
                    onChange={(event) =>
                      setReason(event.target.value)
                    }
                  />

                </label>

              </div>

            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">

              <button
                type="button"
                className={button}
                onClick={cancel}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={primary}
                disabled={
                  busy ||
                  loading ||
                  (mode !== "create" && !selectedTable) ||
                  (
                    mode === "status" &&
                    (
                      !transitions.includes(serviceStatus) ||
                      selectedTable?.status !== "active"
                    )
                  )
                }
              >

                {busy
                  ? <LoaderCircle size={17} className="animate-spin" />
                  : <Save size={17} />}

                {busy
                  ? "Saving..."
                  : mode === "create"
                    ? "Register table"
                    : "Save changes"}

              </button>

            </div>

          </fieldset>

        </form>
      )}

    </section>
  );
}
