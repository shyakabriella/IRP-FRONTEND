"use client";

import {
  useState,
  useEffect,
  useCallback,
} from "react";

import Link from "next/link";
import TableActions from "./TableActions";

import {
  Armchair,
  Building2,
  Store,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  History,
  Users,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import {
  query,
  useData,
  type Page as HotelPage,
  type RecordRow,
} from "@/components/module01/client";

import {
  tableRequest,
  tablePage,
  tableName,
  tableCapacity,
} from "@/modules/tables/services/table-api";

import type {
  TableOutlet,
  OutletTable,
  TableOptions,
  TableStatistics,
  TablePage,
  HistoryRecord,
} from "@/types/tables";

const card =
  "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#575bd5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#484cba] disabled:opacity-50";

const statusColors: Record<string, string> = {
  available: "border-emerald-200 bg-emerald-50 text-emerald-700",
  occupied: "border-red-200 bg-red-50 text-red-700",
  reserved: "border-amber-200 bg-amber-50 text-amber-700",
  cleaning: "border-blue-200 bg-blue-50 text-blue-700",
  out_of_service: "border-slate-300 bg-slate-100 text-slate-600",
};

const dotColors: Record<string, string> = {
  available: "bg-emerald-500",
  occupied: "bg-red-500",
  reserved: "bg-amber-500",
  cleaning: "bg-blue-500",
  out_of_service: "bg-slate-400",
};

function title(value: string) {
  return value.replaceAll("_", " ").replace(
    /\b\w/g,
    (letter) => letter.toUpperCase(),
  );
}

function useLoad<T>(
  key: string,
  loader: (signal: AbortSignal) => Promise<T>,
) {
  const [revision, setRevision] = useState(0);

  const [result, setResult] = useState<{
    key: string;
    data?: T;
    error?: string;
  }>({ key: "" });

  const current = `${key}:${revision}`;

  useEffect(() => {
    const controller = new AbortController();

    loader(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setResult({ key: current, data });
        }
      },
      (cause) => {
        if (!controller.signal.aborted) {
          setResult({
            key: current,
            error:
              cause instanceof Error
                ? cause.message
                : "Unable to load data.",
          });
        }
      },
    );

    return () => controller.abort();
  }, [current, loader]);

  return {
    data: result.key === current
      ? result.data
      : undefined,
    error: result.key === current
      ? result.error
      : undefined,
    reload: () => setRevision((value) => value + 1),
  };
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
      className={`flex items-start gap-2 rounded-xl p-3 text-sm ${
        error
          ? "bg-red-50 text-red-700"
          : "bg-emerald-50 text-emerald-700"
      }`}
    >
      {error
        ? <AlertCircle size={18} className="shrink-0" />
        : <CheckCircle2 size={18} className="shrink-0" />}

      <span>{error || notice}</span>
    </div>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
      <LoaderCircle
        size={18}
        className="animate-spin text-[#575bd5]"
      />
      {text}
    </div>
  );
}

function Pager({
  meta,
  change,
}: {
  meta: TablePage<unknown>["meta"];
  change: (page: number) => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-slate-500">
        {meta.total} records · Page {meta.current_page} of {meta.last_page}
      </p>

      <div className="flex gap-2">
        <button
          className={button}
          disabled={meta.current_page <= 1}
          onClick={() => change(meta.current_page - 1)}
        >
          <ChevronLeft size={15} /> Previous
        </button>

        <button
          className={button}
          disabled={meta.current_page >= meta.last_page}
          onClick={() => change(meta.current_page + 1)}
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

export default function TableManagement() {
  const [hotelPage, setHotelPage] = useState(1);

  const [chosen, setChosen] =
    useState<string | null>(null);

  const hotels = useData<HotelPage<RecordRow>>(
    query("auth/hotels", { page: hotelPage }),
  );

  const hotel =
    chosen ??
    hotels.data?.selected_hotel ??
    "";

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#575bd5]">
            Restaurant setup
          </p>

          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Table Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage outlet tables, seating and service availability.
          </p>
        </div>

        <div className="rounded-2xl bg-indigo-50 p-3 text-[#575bd5]">
          <Armchair size={27} />
        </div>
      </header>

      <section className={card}>
        <h2 className="mb-3 flex items-center gap-2 font-semibold">
          <Building2 size={19} className="text-[#575bd5]" />
          Property workspace
        </h2>

        <Feedback error={hotels.error} />

        <select
          className={input}
          value={hotel}
          aria-label="Select property"
          onChange={(event) =>
            setChosen(event.target.value)
          }
        >
          <option value="">Select property</option>

          {hotel && !hotels.data?.data.some(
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
          <Loading text="Loading available properties..." />
        )}

        {hotels.data && hotels.data.meta.last_page > 1 && (
          <Pager
            meta={hotels.data.meta}
            change={setHotelPage}
          />
        )}

        {hotels.data?.meta.total === 0 && (
          <p className="mt-3 text-sm text-slate-500">
            No properties are available.
            <Link
              href="/hotels"
              className="ml-2 text-[#575bd5]"
            >
              Manage hotels
            </Link>
          </p>
        )}
      </section>

      {hotel ? (
        <HotelTables key={hotel} hotel={hotel} />
      ) : (
        <section className={`${card} py-14 text-center`}>
          <Armchair
            size={42}
            className="mx-auto text-[#575bd5]"
          />

          <h2 className="mt-4 font-semibold">
            Select a property
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Table management is organized by hotel and outlet.
          </p>
        </section>
      )}
    </div>
  );
}

function HotelTables({ hotel }: { hotel: string }) {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState("");

  const path =
    `hotels/${hotel}/table-workspace/outlets?page=${page}`;

  const loader = useCallback(
    (signal: AbortSignal) =>
      tablePage<TableOutlet>(path, signal),
    [path],
  );

  const outlets = useLoad(path, loader);

  return (
    <div className="space-y-5">
      <section className={card}>
        <h2 className="mb-3 flex items-center gap-2 font-semibold">
          <Store size={19} className="text-[#575bd5]" />
          Outlet workspace
        </h2>

        <Feedback error={outlets.error} />

        {!outlets.data && !outlets.error && (
          <Loading text="Loading authorized outlets..." />
        )}

        <select
          className={input}
          value={selected}
          aria-label="Select outlet"
          onChange={(event) =>
            setSelected(event.target.value)
          }
        >
          <option value="">Select outlet</option>

          {selected && !outlets.data?.data.some(
            (row) => row.public_id === selected,
          ) && (
            <option value={selected}>
              Selected outlet
            </option>
          )}

          {outlets.data?.data.map((row) => (
            <option
              key={row.public_id}
              value={row.public_id}
            >
              {row.name} ({row.code})
            </option>
          ))}
        </select>

        {outlets.data && outlets.data.meta.last_page > 1 && (
          <Pager meta={outlets.data.meta} change={setPage} />
        )}

        {outlets.data?.meta.total === 0 && (
          <p className="mt-3 text-sm text-slate-500">
            No accessible outlets.
            <Link
              href="/outlets"
              className="ml-2 text-[#575bd5]"
            >
              Manage outlets
            </Link>
          </p>
        )}
      </section>

      {selected && (
        <OutletWorkspace
          key={selected}
          base={`hotels/${hotel}/outlets/${selected}`}
        />
      )}
    </div>
  );
}

function OutletWorkspace({ base }: { base: string }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [serviceStatus, setServiceStatus] = useState("");

  const [view, setView] =
    useState<"floor" | "list">("floor");

  const [selected, setSelected] = useState("");

  const optionsLoader = useCallback(
    (signal: AbortSignal) =>
      tableRequest<{ data: TableOptions }>(
        `${base}/table-workspace/options`,
        "GET",
        undefined,
        signal,
      ).then((result) => result.data),
    [base],
  );

  const statsLoader = useCallback(
    (signal: AbortSignal) =>
      tableRequest<{ data: TableStatistics }>(
        `${base}/table-workspace/statistics`,
        "GET",
        undefined,
        signal,
      ).then((result) => result.data),
    [base],
  );

  const options = useLoad(
    `${base}:options`,
    optionsLoader,
  );

  const stats = useLoad(
    `${base}:stats`,
    statsLoader,
  );

  const filters = new URLSearchParams({
    page: String(page),
  });

  if (search.trim()) {
    filters.set("search", search.trim());
  }

  if (serviceStatus) {
    filters.set("service_status", serviceStatus);
  }

  const path = `${base}/tables?${filters}`;

  const listLoader = useCallback(
    (signal: AbortSignal) =>
      tablePage<OutletTable>(path, signal),
    [path],
  );

  const list = useLoad(path, listLoader);

  function refresh() {
    options.reload();
    stats.reload();
    list.reload();
  }

  if (options.error) {
    return (
      <section className={`${card} space-y-3`}>
        <Feedback error={options.error} />

        <button className={button} onClick={options.reload}>
          Retry
        </button>
      </section>
    );
  }

  if (!options.data) {
    return (
      <section className={card}>
        <Loading text="Loading table configuration..." />
      </section>
    );
  }

  const config = options.data;

  const tables = list.data?.data ?? [];

  return (
    <div className="space-y-5">
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">
              {config.outlet.name}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {config.hotel.name} · {config.outlet.code}
            </p>
          </div>

          <button className={button} onClick={refresh}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </section>

      <TableActions
        base={base}
        options={config}
        tables={list.data?.data ?? []}
        changed={() => {
          list.reload();
          stats.reload();
        }}
      />

      <Feedback error={stats.error} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <section className={card}>
          <Armchair size={22} className="text-[#575bd5]" />

          <p className="mt-2 text-sm text-slate-500">
            Total tables
          </p>

          <p className="text-3xl font-bold">
            {stats.data?.total ?? "—"}
          </p>
        </section>

        {Object.entries(config.configuration.service_statuses)
          .map(([key, name]) => (
            <section className={card} key={key}>
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    dotColors[key] ?? "bg-slate-400"
                  }`}
                />

                <p className="text-sm text-slate-500">
                  {name}
                </p>
              </div>

              <p className="mt-3 text-3xl font-bold">
                {stats.data?.by_service_status
                  ? stats.data.by_service_status[key] ?? 0
                  : "—"}
              </p>
            </section>
          ))}
      </div>

      {!stats.data?.by_service_status && (
        <p className="text-xs text-slate-500">
          Service-status totals require the backend statistics extension.
          Missing totals are not displayed as zero.
        </p>
      )}

      <section className={`${card} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">
            Outlet tables
          </h2>

          <div className="flex gap-2">
            <button
              className={view === "floor" ? primary : button}
              onClick={() => setView("floor")}
            >
              <LayoutGrid size={16} /> Floor view
            </button>

            <button
              className={view === "list" ? primary : button}
              onClick={() => setView("list")}
            >
              <List size={16} /> List view
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              className={`${input} pl-10`}
              value={search}
              aria-label="Search outlet tables"
              placeholder="Search tables..."
              onChange={(event) =>
                { setSearch(event.target.value); setPage(1); }
              }
              maxLength={100}
            />
          </div>

          <select
            className={input}
            aria-label="Filter service status"
            value={serviceStatus}
            onChange={(event) =>
              { setServiceStatus(event.target.value); setPage(1); }
            }
          >
            <option value="">All service statuses</option>

            {Object.entries(
              config.configuration.service_statuses,
            ).map(([key, name]) => (
              <option value={key} key={key}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-slate-500">
          Search and status filters apply to all tables in this outlet.
        </p>

        <Feedback error={list.error} />

        {!list.data && !list.error && (
          <Loading text="Loading outlet tables..." />
        )}

        {list.data && tables.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
            <Armchair
              size={32}
              className="mx-auto text-slate-400"
            />

            <p className="mt-3 text-sm text-slate-500">
              No matching tables.
            </p>
          </div>
        )}

        {view === "floor" && tables.length > 0 && (
          <>
            <div className="flex flex-wrap gap-3 text-xs text-slate-500">
              {Object.entries(
                config.configuration.service_statuses,
              ).map(([key, name]) => (
                <span
                  key={key}
                  className="flex items-center gap-1.5"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      dotColors[key] ?? "bg-slate-400"
                    }`}
                  />
                  {name}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {tables.map((row) => {
                const service = row.service_status ?? "";

                return (
                  <button
                    key={row.public_id}
                    className={`flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl border-2 p-3 transition hover:shadow-md ${
                      row.status === "inactive"
                        ? "border-slate-300 bg-slate-100 text-slate-500"
                        : statusColors[service] ??
                          "border-slate-200 bg-white text-slate-600"
                    } ${
                      selected === row.public_id
                        ? "ring-2 ring-[#575bd5] ring-offset-2"
                        : ""
                    }`}
                    onClick={() => setSelected(row.public_id)}
                  >
                    <Armchair size={30} />

                    <span className="text-sm font-bold">
                      {tableName(row)}
                    </span>

                    <span className="flex items-center gap-1 text-xs">
                      <Users size={13} />
                      {tableCapacity(row) ?? "—"} seats
                    </span>

                    <span className="text-xs font-medium">
                      {row.status === "inactive"
                        ? "Inactive"
                        : config.configuration.service_statuses[service] ??
                          "Unknown service status"}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-500">
              Table grid preview, not saved physical floor positions.
            </p>
          </>
        )}

        {view === "list" && tables.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-3">Table</th>
                  <th className="p-3">Capacity</th>
                  <th className="p-3">Shape</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Service status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {tables.map((row) => (
                  <tr key={row.public_id}>
                    <td className="p-3 font-semibold">
                      {tableName(row)}
                    </td>

                    <td className="p-3">
                      {tableCapacity(row) ?? "—"}
                    </td>

                    <td className="p-3">
                      {row.shape ? title(row.shape) : "—"}
                    </td>

                    <td className="p-3 capitalize">
                      {row.status}
                    </td>

                    <td className="p-3">
                      {row.service_status
                        ? title(row.service_status)
                        : "—"}
                    </td>

                    <td className="p-3">
                      <button
                        className={button}
                        onClick={() =>
                          setSelected(row.public_id)
                        }
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {list.data && (
          <Pager meta={list.data.meta} change={setPage} />
        )}
      </section>

      {selected && (
        <TableDetails
          key={selected}
          path={`${base}/tables/${selected}`}
          options={config}
          close={() => setSelected("")}
          changed={() => {
            list.reload();
            stats.reload();
          }}
        />
      )}
    </div>
  );
}

function TableDetails({
  path,
  options,
  close,
  changed,
}: {
  path: string;
  options: TableOptions;
  close: () => void;
  changed: () => void;
}) {
  const loader = useCallback(
    (signal: AbortSignal) =>
      tableRequest<{ data: OutletTable }>(
        path,
        "GET",
        undefined,
        signal,
      ).then((result) => result.data),
    [path],
  );

  const result = useLoad(path, loader);

  const [history, setHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const can = (permission: string) =>
    options.permissions[permission] === true;

  async function lifecycle(
    action: "activate" | "deactivate",
  ) {
    if (
      busy ||
      !can(`tables.${action}`) ||
      !window.confirm(`Confirm table ${action}?`)
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await tableRequest(`${path}/${action}`, "PATCH");

      result.reload();
      changed();

      setNotice("Table status updated successfully.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Table update failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  const row = result.data;

  return (
    <section className={`${card} space-y-5`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">
          {row ? tableName(row) : "Table details"}
        </h2>

        <button
          className={button}
          onClick={close}
          disabled={busy}
        >
          Close
        </button>
      </div>

      <Feedback
        error={error || result.error}
        notice={notice}
      />

      {!row && !result.error && (
        <Loading text="Loading table details..." />
      )}

      {row && (
        <>
          <div className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Table", tableName(row)],
              ["Code", row.code ?? "—"],
              ["Capacity", tableCapacity(row) ?? "—"],
              ["Shape", row.shape ?? "—"],
              ["Configuration status", row.status],
              ["Service status", row.service_status ?? "—"],
            ].map(([key, value]) => (
              <div key={key}>
                <p className="text-xs text-slate-500">
                  {key}
                </p>

                <p className="mt-1 text-sm font-semibold capitalize">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {row.status === "inactive" &&
              can("tables.activate") && (
                <button
                  className={primary}
                  disabled={busy}
                  onClick={() => lifecycle("activate")}
                >
                  Activate table
                </button>
              )}

            {row.status === "active" &&
              can("tables.deactivate") && (
                <button
                  className={`${button} text-red-700`}
                  disabled={busy}
                  onClick={() => lifecycle("deactivate")}
                >
                  Deactivate table
                </button>
              )}

            {can("tables.history.view") && (
              <button
                className={button}
                onClick={() => setHistory((value) => !value)}
              >
                <History size={17} />
                {history ? "Hide history" : "Status history"}
              </button>
            )}
          </div>

          {row.service_status && (
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-sm font-semibold">
                Allowed next service statuses
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {(options.configuration.service_transitions[
                  row.service_status
                ] ?? []).map((status) => (
                  <span
                    key={status}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                      statusColors[status] ??
                      "border-slate-200 bg-slate-50"
                    }`}
                  >
                    {options.configuration.service_statuses[status] ??
                      title(status)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {history && can("tables.history.view") && (
            <TableHistory path={`${path}/history`} />
          )}
        </>
      )}
    </section>
  );
}

function TableHistory({ path }: { path: string }) {
  const [page, setPage] = useState(1);

  const endpoint = `${path}?page=${page}`;

  const loader = useCallback(
    (signal: AbortSignal) =>
      tablePage<HistoryRecord>(endpoint, signal),
    [endpoint],
  );

  const history = useLoad(endpoint, loader);

  return (
    <div className="space-y-4 border-t border-slate-200 pt-5">
      <h3 className="font-semibold">
        Table status history
      </h3>

      <Feedback error={history.error} />

      {!history.data && !history.error && (
        <Loading text="Loading table history..." />
      )}

      {history.data?.data.length === 0 && (
        <p className="text-sm text-slate-500">
          No recorded status changes.
        </p>
      )}

      {history.data?.data.map((row, index) => (
        <div
          key={String(row.public_id ?? row.id ?? index)}
          className="flex gap-3 rounded-xl border border-slate-200 p-3"
        >
          <History
            size={18}
            className="mt-1 shrink-0 text-[#575bd5]"
          />

          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            {Object.entries(row)
              .filter(([key, value]) =>
                [
                  "previous_status",
                  "old_status",
                  "from_status",
                  "new_status",
                  "to_status",
                  "previous_service_status",
                  "new_service_status",
                  "status",
                  "reason",
                  "created_at",
                  "changed_at",
                ].includes(key) &&
                (
                  typeof value === "string" ||
                  typeof value === "number"
                ),
              )
              .map(([key, value]) => (
                <div key={key}>
                  <p className="text-xs text-slate-500">
                    {title(key)}
                  </p>

                  <p className="text-sm">
                    {String(value)}
                  </p>
                </div>
              ))}
          </div>
        </div>
      ))}

      {history.data && (
        <Pager meta={history.data.meta} change={setPage} />
      )}
    </div>
  );
}
