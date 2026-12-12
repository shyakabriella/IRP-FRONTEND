"use client";

import { useEffect, useState } from "react";
import {
  BellRing,
  Clock,
  CheckCircle,
  Hand,
  RefreshCw,
  AlertTriangle,
  History,
  X,
} from "lucide-react";

import {
  query,
  useData,
  type Page as HotelPage,
  type RecordRow,
} from "@/components/module01/client";

import {
  serviceRequest,
  type ServiceRecord,
  type Outlet,
  type Options,
  type Statistics,
  type HistoryRecord,
  type Page,
} from "@/modules/service-requests/services/request-api";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#575bd5]";

const button =
  "rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-40";

const primary =
  "rounded-lg bg-[#575bd5] px-3 py-2 text-sm font-medium text-white hover:bg-[#464abc] disabled:opacity-40";

const pretty = (value: string) =>
  value.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Request failed.";

const dateText = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : "—";

const permissionFor: Record<string, string> = {
  acknowledged: "acknowledge",
  in_progress: "start",
  completed: "complete",
  cancelled: "cancel",
  rejected: "reject",
};

const actionLabel: Record<string, string> = {
  acknowledged: "Acknowledge",
  in_progress: "Start service",
  completed: "Complete",
  cancelled: "Cancel",
  rejected: "Reject",
};

type Dialog = {
  item: ServiceRecord;
  action: string;
};

export default function ServiceRequestManagement() {
  const [hotelPage, setHotelPage] = useState(1);
  const [hotel, setHotel] = useState("");

  const hotels = useData<HotelPage<RecordRow>>(
    query("auth/hotels", { page: hotelPage }),
  );

  const selected =
    hotels.data?.data.find((row) => row.id === hotel) ??
    hotels.data?.data.find(
      (row) => row.id === hotels.data?.selected_hotel,
    ) ??
    hotels.data?.data[0];

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-widest text-[#575bd5]">
            RESTAURANT OPERATIONS
          </p>

          <h1 className="mt-2 text-2xl font-bold">
            Service Requests
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor and respond to customer service requests.
          </p>
        </div>

        <span className="rounded-2xl bg-indigo-50 p-4 text-[#575bd5]">
          <BellRing size={28} />
        </span>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="grid gap-2 text-sm font-medium">
          Property workspace

          <select
            className={input}
            value={selected?.id ?? ""}
            onChange={(e) => setHotel(e.target.value)}
          >
            <option value="">Select property</option>

            {hotels.data?.data.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </label>

        {(hotels.data?.meta.last_page ?? 0) > 1 && (
          <div className="mt-3 flex gap-2">
            <button
              className={button}
              disabled={hotelPage <= 1}
              onClick={() => setHotelPage((p) => p - 1)}
            >
              Previous
            </button>

            <button
              className={button}
              disabled={hotelPage >= (hotels.data?.meta.last_page ?? 1)}
              onClick={() => setHotelPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        )}

        {hotels.error && (
          <p className="mt-3 text-sm text-red-600">{hotels.error}</p>
        )}
      </section>

      {selected && (
        <HotelWorkspace key={selected.id} hotel={selected.id} />
      )}
    </main>
  );
}

function HotelWorkspace({ hotel }: { hotel: string }) {
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [outlet, setOutlet] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const all: Outlet[] = [];
        let page = 1;

        while (!controller.signal.aborted) {
          const result = await serviceRequest<Page<Outlet>>(
            `hotels/${hotel}/service-request-workspace/outlets?page=${page}`,
            "GET",
            undefined,
            controller.signal,
          );

          all.push(...result.data);

          if (page >= (result.last_page ?? result.meta?.last_page ?? 1)) {
            break;
          }

          page += 1;
        }

        if (!controller.signal.aborted) {
          setOutlets(all);
          setOutlet(all[0]?.public_id ?? "");
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(errorText(cause));
      }
    }

    void load();

    return () => controller.abort();
  }, [hotel]);

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="grid gap-2 text-sm font-medium">
          Outlet workspace

          <select
            className={input}
            value={outlet}
            onChange={(e) => setOutlet(e.target.value)}
          >
            <option value="">Select outlet</option>

            {outlets.map((row) => (
              <option key={row.public_id} value={row.public_id}>
                {row.name}
              </option>
            ))}
          </select>
        </label>

        {error && <p className="mt-3 text-red-600">{error}</p>}
      </section>

      {outlet && (
        <OutletWorkspace
          key={`${hotel}:${outlet}`}
          base={`hotels/${hotel}/outlets/${outlet}`}
        />
      )}
    </>
  );
}

function OutletWorkspace({ base }: { base: string }) {
  const [options, setOptions] = useState<Options | null>(null);
  const [stats, setStats] = useState<Statistics | null>(null);
  const [records, setRecords] = useState<ServiceRecord[]>([]);
  const [status, setStatus] = useState("pending");
  const [type, setType] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [reason, setReason] = useState("");
  const [newPriority, setNewPriority] = useState("high");

  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyLastPage, setHistoryLastPage] = useState(1);

  const workspace = `${base}/service-request-workspace`;
  const endpoint = `${base}/service-requests`;

  useEffect(() => {
    const controller = new AbortController();

    serviceRequest<{ data: Options }>(
      `${workspace}/options`,
      "GET",
      undefined,
      controller.signal,
    ).then(
      (result) => {
        if (!controller.signal.aborted) setOptions(result.data);
      },
      (cause) => {
        if (!controller.signal.aborted) setError(errorText(cause));
      },
    );

    return () => controller.abort();
  }, [workspace, revision]);

  useEffect(() => {
    const controller = new AbortController();

    const filters = new URLSearchParams({
      page: String(page),
      per_page: "20",
    });

    if (status) filters.set("status", status);
    if (type) filters.set("request_type", type);
    if (priority) filters.set("priority", priority);

    let running = false;

    async function load() {
      if (running || controller.signal.aborted) return;

      running = true;

      try {
        const [statistics, list] = await Promise.all([
          serviceRequest<{ data: Statistics }>(
            `${workspace}/statistics`,
            "GET",
            undefined,
            controller.signal,
          ),
          serviceRequest<Page<ServiceRecord>>(
            `${endpoint}?${filters}`,
            "GET",
            undefined,
            controller.signal,
          ),
        ]);

        if (!controller.signal.aborted) {
          setStats(statistics.data);
          setRecords(list.data);
          setLastPage(list.meta?.last_page ?? list.last_page ?? 1);
          setError("");
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(errorText(cause));
      } finally {
        running = false;

        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();

    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 15000);

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [workspace, endpoint, status, type, priority, page, revision]);

  const can = (permission: string) =>
    options?.permissions[`service-requests.${permission}`] === true;

  function open(item: ServiceRecord, action: string) {
    setReason("");
    setHistory([]);
    setHistoryPage(1);
    setNewPriority(item.priority);
    setDialog({ item, action });
  }

  useEffect(() => {
    if (!dialog || dialog.action !== "history") return;

    const controller = new AbortController();

    serviceRequest<Page<HistoryRecord>>(
      `${endpoint}/${dialog.item.public_id}/history?page=${historyPage}`,
      "GET",
      undefined,
      controller.signal,
    ).then(
      (result) => {
        if (!controller.signal.aborted) {
          setHistory(result.data);
          setHistoryLastPage(result.meta?.last_page ?? result.last_page ?? 1);
        }
      },
      (cause) => {
        if (!controller.signal.aborted) setError(errorText(cause));
      },
    );

    return () => controller.abort();
  }, [dialog, endpoint, historyPage]);

  async function submit() {
    if (!dialog || busy || dialog.action === "history") return;

    setBusy(true);
    setError("");

    const target = `${endpoint}/${dialog.item.public_id}`;

    try {
      if (dialog.action === "priority") {
        await serviceRequest(`${target}/priority`, "PATCH", {
          priority: newPriority,
          reason: reason.trim(),
        });
      } else if (dialog.action === "escalate") {
        await serviceRequest(`${target}/escalate`, "POST", {
          reason: reason.trim(),
        });
      } else {
        await serviceRequest(`${target}/status`, "PATCH", {
          status: dialog.action,
          reason: reason.trim() || null,
        });
      }

      setDialog(null);
      setRevision((v) => v + 1);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  const cards = [
    ["Pending", stats?.by_status.pending, Clock],
    ["Acknowledged", stats?.by_status.acknowledged, Hand],
    ["In progress", stats?.by_status.in_progress, BellRing],
    ["Completed", stats?.by_status.completed, CheckCircle],
    ["Overdue", stats?.overdue, AlertTriangle],
    ["Escalated", stats?.escalated, AlertTriangle],
  ] as const;

  const requiresReason = dialog && [
    "priority",
    "escalate",
    "cancelled",
    "rejected",
  ].includes(dialog.action);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        {cards.map(([name, count, Icon]) => (
          <div
            key={name}
            className="rounded-2xl border border-slate-200 bg-white p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                {name}
              </span>

              <Icon
                size={19}
                className={name === "Overdue"
                  ? "text-red-500"
                  : "text-[#575bd5]"}
              />
            </div>

            <p className="mt-3 text-2xl font-bold">{count ?? "—"}</p>
          </div>
        ))}
      </div>

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold">Customer requests</h2>
            <p className="mt-1 text-xs text-slate-500">
              Automatically refreshes every 15 seconds.
            </p>
          </div>

          <button
            className={`${button} flex items-center gap-2`}
            onClick={() => setRevision((v) => v + 1)}
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-medium">
            Status
            <select
              className={input}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
                setRecords([]);
                setLoading(true);
              }}
            >
              <option value="">All statuses</option>
              {(options?.statuses ?? ["pending"]).map((value) => (
                <option key={value} value={value}>{pretty(value)}</option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-xs font-medium">
            Request type
            <select
              className={input}
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
                setRecords([]);
                setLoading(true);
              }}
            >
              <option value="">All types</option>
              {Object.entries(options?.types ?? {}).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-xs font-medium">
            Priority
            <select
              className={input}
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                setPage(1);
                setRecords([]);
                setLoading(true);
              }}
            >
              <option value="">All priorities</option>
              {options?.priorities.map((value) => (
                <option key={value} value={value}>{pretty(value)}</option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && <p className="text-sm text-slate-500">Loading requests...</p>}

        {!loading && !error && records.length === 0 && (
          <div className="py-14 text-center">
            <BellRing size={42} className="mx-auto text-slate-300" />
            <h3 className="mt-4 font-semibold">No customer requests</h3>
            <p className="mt-2 text-sm text-slate-500">
              Requests matching your filters will appear here.
            </p>
          </div>
        )}

        <div className="grid gap-4 xl:grid-cols-2">
          {records.map((item) => {
            const active = options?.active_statuses.includes(item.status);
            const transitions = options?.transitions[item.status] ?? [];

            return (
              <article
                key={item.public_id}
                className={`space-y-4 rounded-2xl border p-4 ${
                  item.is_overdue
                    ? "border-red-200 bg-red-50/30"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="rounded-xl bg-indigo-50 p-3 text-[#575bd5]">
                    <BellRing size={23} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">
                      {item.session?.table?.name ?? "Customer table"}
                    </p>
                    <h3 className="font-bold">
                      {options?.types[item.request_type] ?? pretty(item.request_type)}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {item.participant?.display_name ?? "Guest"}
                    </p>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium">
                    {pretty(item.status)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <span className={`rounded-full px-3 py-1 ${
                    item.priority === "urgent"
                      ? "bg-red-100 text-red-700"
                      : item.priority === "high"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                  }`}>
                    {pretty(item.priority)} priority
                  </span>

                  {item.is_overdue && (
                    <span className="rounded-full bg-red-100 px-3 py-1 text-red-700">
                      Overdue
                    </span>
                  )}

                  {item.escalated_at && (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">
                      Escalated
                    </span>
                  )}
                </div>

                <div className="grid gap-2 text-xs text-slate-500">
                  <p>Requested: {dateText(item.requested_at)}</p>
                  <p>Response due: {dateText(item.response_due_at)}</p>
                  {item.acknowledged_by && (
                    <p>Acknowledged by: {item.acknowledged_by}</p>
                  )}
                  {item.response_time_seconds != null && (
                    <p>Response time: {item.response_time_seconds} seconds</p>
                  )}
                </div>

                {item.customer_note && (
                  <p className="break-words rounded-xl bg-slate-50 p-3 text-sm">
                    {item.customer_note}
                  </p>
                )}

                {item.closure_reason && (
                  <p className="text-sm text-slate-600">
                    Reason: {item.closure_reason}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {transitions
                    .filter((next) => can(permissionFor[next]))
                    .filter((next) => !(
                      next === "completed" &&
                      ["request_payment", "request_cancellation"].includes(item.request_type)
                    ))
                    .map((next) => (
                      <button
                        key={next}
                        className={["cancelled", "rejected"].includes(next) ? button : primary}
                        onClick={() => open(item, next)}
                      >
                        {actionLabel[next] ?? pretty(next)}
                      </button>
                    ))}

                  {active && can("priority.update") && (
                    <button className={button} onClick={() => open(item, "priority")}>
                      Priority
                    </button>
                  )}

                  {active && !item.escalated_at && can("escalate") && (
                    <button className={button} onClick={() => open(item, "escalate")}>
                      Escalate
                    </button>
                  )}

                  {can("history.view") && (
                    <button
                      className={`${button} flex items-center gap-1`}
                      onClick={() => open(item, "history")}
                    >
                      <History size={15} /> History
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            className={button}
            disabled={page <= 1}
            onClick={() => setPage((v) => v - 1)}
          >
            Previous
          </button>

          <span className="text-xs">Page {page} of {lastPage}</span>

          <button
            className={button}
            disabled={page >= lastPage}
            onClick={() => setPage((v) => v + 1)}
          >
            Next
          </button>
        </div>
      </section>

      {dialog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Manage service request"
            className="max-h-[85vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex justify-between gap-3">
              <h2 className="text-lg font-bold">
                {actionLabel[dialog.action] ?? pretty(dialog.action)}
              </h2>

              <button
                aria-label="Close"
                disabled={busy}
                onClick={() => setDialog(null)}
              >
                <X size={22} />
              </button>
            </div>

            <p className="text-sm text-slate-500">
              {dialog.item.session?.table?.name ?? "Customer request"} —{" "}
              {options?.types[dialog.item.request_type]}
            </p>

            {error && <p className="text-sm text-red-600">{error}</p>}

            {dialog.action === "history" ? (
              <>
                {history.map((entry, i) => (
                  <div key={i} className="space-y-1 border-l-2 border-indigo-200 py-2 pl-4">
                    <p className="text-sm font-semibold">{pretty(entry.event)}</p>
                    <p className="text-xs text-slate-500">
                      {entry.performed_by ?? pretty(entry.actor_type)} ·{" "}
                      {dateText(entry.created_at)}
                    </p>
                    {entry.reason && <p className="text-sm">{entry.reason}</p>}
                  </div>
                ))}

                <div className="flex justify-between">
                  <button
                    className={button}
                    disabled={historyPage <= 1}
                    onClick={() => setHistoryPage((v) => v - 1)}
                  >
                    Previous
                  </button>

                  <button
                    className={button}
                    disabled={historyPage >= historyLastPage}
                    onClick={() => setHistoryPage((v) => v + 1)}
                  >
                    Next
                  </button>
                </div>
              </>
            ) : (
              <>
                {dialog.action === "priority" && (
                  <label className="grid gap-2 text-sm">
                    New priority
                    <select
                      className={input}
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value)}
                    >
                      {options?.priorities.map((value) => (
                        <option key={value} value={value}>{pretty(value)}</option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="grid gap-2 text-sm">
                  Reason {requiresReason ? "*" : "(optional)"}
                  <textarea
                    className={input}
                    rows={3}
                    maxLength={1000}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </label>

                <div className="flex justify-end gap-2">
                  <button
                    className={button}
                    disabled={busy}
                    onClick={() => setDialog(null)}
                  >
                    Close
                  </button>

                  <button
                    className={primary}
                    disabled={busy || Boolean(requiresReason && !reason.trim())}
                    onClick={() => void submit()}
                  >
                    {busy ? "Processing..." : "Confirm"}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
