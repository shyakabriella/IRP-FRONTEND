"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  BellRing,
  ClipboardList,
  Wallet,
  XCircle,
  Clock,
  CheckCircle2,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  X,
} from "lucide-react";

const actions = [
  {
    type: "call_waiter",
    label: "Call Waiter",
    description: "Request staff assistance",
    icon: BellRing,
    color: "text-[#575bd5] bg-indigo-50",
    statuses: ["pending", "active", "payment_pending"],
  },
  {
    type: "make_order",
    label: "Make Order",
    description: "Ask to place an order",
    icon: ClipboardList,
    color: "text-[#575bd5] bg-indigo-50",
    statuses: ["active"],
  },
  {
    type: "request_payment",
    label: "To Pay",
    description: "Request payment assistance",
    icon: Wallet,
    color: "text-emerald-600 bg-emerald-50",
    statuses: ["active", "payment_pending"],
  },
  {
    type: "request_cancellation",
    label: "Cancel",
    description: "Request cancellation",
    icon: XCircle,
    color: "text-red-600 bg-red-50",
    statuses: ["active", "payment_pending"],
  },
];

type CustomerRequest = {
  public_id: string;
  request_type: string;
  status: string;
  customer_note?: string | null;
  requested_at: string;
  response_due_at?: string | null;
  acknowledged_at?: string | null;
  completed_at?: string | null;
  can_withdraw: boolean;
};

type RequestPage = {
  data: CustomerRequest[];
  meta?: {
    current_page: number;
    last_page: number;
    total: number;
  };
};

type Selection = {
  type: string;
  label: string;
  key: string;
};

const activeStatuses = [
  "pending",
  "acknowledged",
  "in_progress",
];

const statusLabel: Record<string, string> = {
  pending: "Waiting for staff",
  acknowledged: "Staff acknowledged",
  in_progress: "Service in progress",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  acknowledged: "bg-indigo-50 text-indigo-700",
  in_progress: "bg-blue-50 text-blue-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-600",
  rejected: "bg-red-50 text-red-700",
};

function message(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to complete your request.";
}

async function api<T>(
  path: string,
  data?: object,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(
    `/api/customer-service/${path}`,
    {
      method: data === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      signal,
      headers: data === undefined
        ? { Accept: "application/json" }
        : {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
      body: data === undefined
        ? undefined
        : JSON.stringify(data),
    },
  );

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message ?? "Restaurant service unavailable.",
    );
  }

  return result as T;
}

export default function CustomerRequests({
  sessionStatus,
}: {
  sessionStatus: string;
}) {
  const [records, setRecords] = useState<CustomerRequest[]>([]);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [withdrawal, setWithdrawal] = useState<CustomerRequest | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [revision, setRevision] = useState(0);

  const [activeRecords, setActiveRecords] = useState<CustomerRequest[]>([]);

  const submitting = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    let running = false;

    async function load() {
      if (running || controller.signal.aborted) return;

      running = true;

      try {
        const first = await api<RequestPage>(
          "requests?page=1",
          undefined,
          controller.signal,
        );

        const current = page === 1
          ? first
          : await api<RequestPage>(
              `requests?page=${page}`,
              undefined,
              controller.signal,
            );

        if (!controller.signal.aborted) {
          setRecords(current.data);
          setLastPage(current.meta?.last_page ?? 1);

          setActiveRecords(
            first.data.filter(
              (item) => activeStatuses.includes(item.status),
            ),
          );
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(message(cause));
        }
      } finally {
        running = false;

        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 10000);

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [page, revision]);

  function select(type: string, label: string) {
    setError("");
    setSuccess("");
    setNote("");

    setSelection({
      type,
      label,
      key: crypto.randomUUID(),
    });
  }

  async function send() {
    if (!selection || submitting.current) return;

    submitting.current = true;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api("create-request", {
        request_type: selection.type,
        idempotency_key: selection.key,
        customer_note: note.trim() || null,
      });

      setSelection(null);
      setNote("");
      setSuccess("Your request has been sent to the restaurant staff.");
      setPage(1);
      setRevision((value) => value + 1);
    } catch (cause) {
      setError(message(cause));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  async function withdraw() {
    if (!withdrawal || submitting.current) return;

    submitting.current = true;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api("withdraw-request", {
        public_id: withdrawal.public_id,
        reason: note.trim() || null,
      });

      setWithdrawal(null);
      setNote("");
      setSuccess("Your pending request has been withdrawn.");
      setRevision((value) => value + 1);
    } catch (cause) {
      setError(message(cause));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  function close() {
    if (busy) return;

    setSelection(null);
    setWithdrawal(null);
    setNote("");
    setError("");
  }

  return (
    <div className="space-y-5">
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            How can we help you?
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select the service you need.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {actions.map((action) => {
            const Icon = action.icon;

            const alreadyRequested = activeRecords.some(
              (record) => record.request_type === action.type,
            );

            const allowed = action.statuses.includes(sessionStatus);

            return (
              <button
                type="button"
                key={action.type}
                disabled={
                  busy ||
                  loading ||
                  !allowed ||
                  alreadyRequested
                }
                onClick={() => select(action.type, action.label)}
                className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm transition active:scale-95 disabled:opacity-50"
              >
                <span className={`rounded-2xl p-3 ${action.color}`}>
                  <Icon size={28} />
                </span>

                <span className="mt-3 text-sm font-bold text-slate-900">
                  {action.label}
                </span>

                <span className="mt-1 text-xs leading-5 text-slate-500">
                  {alreadyRequested
                    ? "Already requested"
                    : !allowed
                      ? "Not available yet"
                      : action.description}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {success && (
        <div
          role="status"
          className="flex gap-2 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <CheckCircle2 size={20} className="shrink-0" />
          {success}
        </div>
      )}

      {error && !selection && !withdrawal && (
        <div
          role="alert"
          className="flex gap-2 rounded-2xl bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={20} className="shrink-0" />
          {error}
        </div>
      )}

      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">My service requests</h2>
            <p className="mt-1 text-xs text-slate-500">
              Track your request status.
            </p>
          </div>

          <button
            type="button"
            aria-label="Refresh service requests"
            className="rounded-xl bg-indigo-50 p-3 text-[#575bd5]"
            onClick={() => {
              setError("");
              setRevision((value) => value + 1);
            }}
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
            <LoaderCircle size={18} className="animate-spin" />
            Loading requests...
          </div>
        )}

        {!loading && records.length === 0 && (
          <div className="py-8 text-center">
            <BellRing size={32} className="mx-auto text-slate-300" />

            <p className="mt-3 text-sm font-medium text-slate-600">
              No requests yet
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Your service requests will appear here.
            </p>
          </div>
        )}

        {records.map((record) => {
          const action = actions.find(
            (item) => item.type === record.request_type,
          );

          const Icon = action?.icon ?? BellRing;

          return (
            <article
              key={record.public_id}
              className="space-y-3 rounded-2xl border border-slate-100 p-3"
            >
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-indigo-50 p-3 text-[#575bd5]">
                  <Icon size={20} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {action?.label ?? "Service request"}
                  </p>

                  <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs ${
                    statusStyle[record.status] ?? "bg-slate-100 text-slate-600"
                  }`}>
                    {statusLabel[record.status] ?? record.status}
                  </span>
                </div>
              </div>

              {record.customer_note && (
                <p className="break-words rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                  {record.customer_note}
                </p>
              )}

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Clock size={14} />

                {new Date(record.requested_at).toLocaleString()}
              </div>

              {record.can_withdraw && (
                <button
                  type="button"
                  disabled={busy}
                  className="w-full rounded-xl border border-red-100 px-3 py-3 text-sm font-medium text-red-600 disabled:opacity-40"
                  onClick={() => {
                    setError("");
                    setSuccess("");
                    setNote("");
                    setWithdrawal(record);
                  }}
                >
                  Withdraw request
                </button>
              )}
            </article>
          );
        })}

        {lastPage > 1 && (
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              disabled={page <= 1}
              className="rounded-lg border px-3 py-2 disabled:opacity-40"
              onClick={() => setPage((value) => value - 1)}
            >
              Previous
            </button>

            <span>{page} / {lastPage}</span>

            <button
              type="button"
              disabled={page >= lastPage}
              className="rounded-lg border px-3 py-2 disabled:opacity-40"
              onClick={() => setPage((value) => value + 1)}
            >
              Next
            </button>
          </div>
        )}

        <p className="text-center text-xs text-slate-400">
          Automatically updates every 10 seconds
        </p>
      </section>

      {(selection || withdrawal) && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 p-4 sm:items-center">
          <section
            role="dialog"
            aria-modal="true"
            aria-label={selection?.label ?? "Withdraw request"}
            className="w-full max-w-md space-y-4 rounded-3xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">
                {selection?.label ?? "Withdraw request"}
              </h2>

              <button
                type="button"
                aria-label="Close"
                disabled={busy}
                onClick={close}
                className="rounded-xl bg-slate-100 p-2"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-sm leading-6 text-slate-500">
              {withdrawal
                ? "Are you sure you want to withdraw this pending request?"
                : "Your request will be sent to the restaurant staff."}
            </p>

            {selection?.type === "request_cancellation" && (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                This requests staff assistance with cancellation.
                It does not automatically cancel an order or payment.
              </p>
            )}

            <label className="grid gap-2 text-sm font-medium">
              {withdrawal ? "Reason" : "Additional note"} (optional)

              <textarea
                className="w-full rounded-2xl border border-slate-200 p-4 outline-none focus:border-[#575bd5]"
                rows={3}
                maxLength={1000}
                value={note}
                disabled={busy}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Add a message for restaurant staff..."
              />
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={busy}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-4 font-semibold text-white disabled:opacity-50 ${
                withdrawal ? "bg-red-600" : "bg-[#575bd5]"
              }`}
              onClick={() => {
                if (withdrawal) void withdraw();
                else void send();
              }}
            >
              {busy && <LoaderCircle size={20} className="animate-spin" />}

              {busy
                ? "Processing..."
                : withdrawal
                  ? "Confirm withdrawal"
                  : "Send request"}
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
