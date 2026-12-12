"use client";

import {
  useState,
  useEffect,
  type ReactNode,
  type FormEvent,
} from "react";

import {
  Users,
  Building2,
  Store,
  Clock,
  Armchair,
  Wallet,
  CheckCircle2,
  Ban,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  History,
  UserPlus,
  X,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import {
  query,
  useData,
  type Page,
  type RecordRow,
} from "@/components/module01/client";

import {
  sessionRequest,
} from "@/modules/customer-sessions/services/session-api";

import type {
  CustomerSession,
  SessionPage,
  SessionOptions,
  SessionOutlet,
  SessionStatistics,
  SessionParticipant,
  SessionHistory,
  LaravelPage,
} from "@/types/customer-sessions";

const card =
  "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#575bd5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#484cba] disabled:opacity-50";

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to complete the operation.";
}

function title(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/^./, (character) => character.toUpperCase());
}

function sessionName(session: CustomerSession) {
  return session.table?.name ??
    session.outlet_table?.name ??
    `Session ${session.public_id.slice(-8)}`;
}

function date(value?: string | null) {
  if (!value) return "—";

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleString();
}

function useSessionData<T>(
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

    sessionRequest<T>(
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
            error: errorMessage(cause),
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

function Feedback({ error }: { error?: string }) {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
    >
      <AlertCircle size={18} />
      {error}
    </div>
  );
}

function Loading() {
  return (
    <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500">
      <LoaderCircle
        size={18}
        className="animate-spin text-[#575bd5]"
      />
      Loading customer sessions...
    </div>
  );
}

function Pager({
  page,
  last,
  change,
}: {
  page: number;
  last: number;
  change: (page: number) => void;
}) {
  if (last <= 1) return null;

  return (
    <div className="flex items-center justify-between gap-2 pt-4">
      <button
        type="button"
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
        type="button"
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

function Status({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700",
    active: "bg-emerald-50 text-emerald-700",
    payment_pending: "bg-indigo-50 text-indigo-700",
    completed: "bg-sky-50 text-sky-700",
    cancelled: "bg-red-50 text-red-700",
    expired: "bg-slate-100 text-slate-600",
  };

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${colors[status] ?? colors.expired}`}>
      {title(status)}
    </span>
  );
}

function Modal({
  heading,
  close,
  children,
  busy = false,
}: {
  heading: string;
  close: () => void;
  children: ReactNode;
  busy?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-100 p-5">
          <h2 className="font-semibold">
            {heading}
          </h2>

          <button
            type="button"
            className={button}
            onClick={close}
            disabled={busy}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </header>

        <div className="space-y-4 p-5">
          {children}
        </div>
      </section>
    </div>
  );
}

function HistoryPanel({ path }: { path: string }) {
  const [page, setPage] = useState(1);

  const history = useSessionData<{
    data: LaravelPage<SessionHistory>;
  }>(`${path}/history?page=${page}`);

  return (
    <>
      <Feedback error={history.error} />

      {history.loading && <Loading />}

      {history.data?.data.data.length === 0 && (
        <p className="text-sm text-slate-500">
          No session history found.
        </p>
      )}

      {history.data?.data.data.map((item) => (
        <article
          key={item.id}
          className="rounded-xl border border-slate-200 p-4"
        >
          <div className="flex justify-between gap-2">
            <p className="font-semibold">
              {title(item.event)}
            </p>

            <p className="text-xs text-slate-500">
              {date(item.created_at)}
            </p>
          </div>

          <p className="mt-2 text-xs text-slate-500">
            Actor: {title(item.actor_type)}
          </p>

          {item.new_status && (
            <div className="mt-2">
              <Status status={item.new_status} />
            </div>
          )}

          {item.reason && (
            <p className="mt-2 text-sm text-slate-600">
              {item.reason}
            </p>
          )}
        </article>
      ))}

      <Pager
        page={page}
        last={history.data?.data.last_page ?? 1}
        change={setPage}
      />
    </>
  );
}

function ParticipantsPanel({
  path,
  permissions,
  live,
  changed,
}: {
  path: string;
  permissions: Record<string, boolean>;
  live: boolean;
  changed: () => void;
}) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invitation, setInvitation] = useState("");
  const [expires, setExpires] = useState("");
  const [selected, setSelected] = useState("");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");

  const participants = useSessionData<
    LaravelPage<SessionParticipant>
  >(`${path}/participants?page=${page}`, revision);

  async function invite() {
    if (busy || !live) return;

    if (!window.confirm("Create a new customer invitation?")) {
      return;
    }

    setBusy(true);
    setError("");
    setInvitation("");
    setExpires("");
    setNotice("");

    try {
      const result = await sessionRequest<{
        data: Record<string, unknown>;
      }>(`${path}/invitations`, "POST", {});

      const token =
        result.data.invitation_token ??
        result.data.token;

      if (typeof token !== "string" || !token) {
        setNotice(
          "Invitation created, but its credential format requires integration review.",
        );

        return;
      }

      setInvitation(token);

      if (typeof result.data.expires_at === "string") {
        setExpires(result.data.expires_at);
      }

    } catch (cause) {
      setError(errorMessage(cause));

    } finally {
      setBusy(false);
    }
  }

  async function revoke(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy || !selected || !reason.trim() || !live) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await sessionRequest(
        `${path}/participants/${selected}`,
        "DELETE",
        { reason: reason.trim() },
      );

      setSelected("");
      setReason("");
      setNotice("Customer access revoked.");
      setRevision((value) => value + 1);
      changed();

    } catch (cause) {
      setError(errorMessage(cause));

    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Feedback error={error || participants.error} />

      {notice && (
        <p
          role="status"
          className="rounded-xl bg-indigo-50 p-3 text-sm text-[#575bd5]"
        >
          {notice}
        </p>
      )}

      {live && permissions["customer-sessions.participants.add"] && (
        <button
          type="button"
          className={primary}
          disabled={busy}
          onClick={() => void invite()}
        >
          <UserPlus size={17} />
          Create invitation
        </button>
      )}

      {invitation && (
        <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
          <h3 className="font-semibold">
            Customer invitation
          </h3>

          <p className="text-xs text-slate-600">
            Share this private invitation only with the intended customer.
          </p>

          <input
            className={input}
            readOnly
            value={invitation}
            aria-label="Customer invitation token"
          />

          {expires && (
            <p className="text-xs text-slate-500">
              Expires: {date(expires)}
            </p>
          )}

          <button
            type="button"
            className={button}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(invitation);
                setNotice("Invitation copied.");
              } catch {
                setError("Select and copy the invitation manually.");
              }
            }}
          >
            Copy invitation
          </button>

          <button
            type="button"
            className={button}
            onClick={() => setInvitation("")}
          >
            Hide invitation
          </button>
        </div>
      )}

      {participants.loading && <Loading />}

      {participants.data?.data.map((participant) => (
        <article
          key={participant.public_id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
        >
          <div>
            <p className="font-semibold">
              {participant.display_name || "Customer"}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              {title(participant.participant_type)}
              {" · "}
              {title(participant.status)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Joined: {date(participant.joined_at)}
            </p>
          </div>

          {live &&
            participant.status === "active" &&
            permissions["customer-sessions.participants.revoke"] && (
              <button
                type="button"
                className={`${button} text-red-600`}
                disabled={busy}
                onClick={() => {
                  setSelected(participant.public_id);
                  setReason("");
                }}
              >
                Revoke access
              </button>
            )}
        </article>
      ))}

      {participants.data?.data.length === 0 && (
        <p className="text-sm text-slate-500">
          No participants found.
        </p>
      )}

      <Pager
        page={page}
        last={participants.data?.last_page ?? 1}
        change={setPage}
      />

      {selected && (
        <form
          onSubmit={revoke}
          className="space-y-3 rounded-xl border border-red-200 p-4"
        >
          <h3 className="font-semibold">
            Revoke customer access
          </h3>

          <label className="grid gap-2 text-sm">
            Reason *

            <textarea
              className={input}
              value={reason}
              maxLength={1000}
              rows={3}
              required
              disabled={busy}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={button}
              disabled={busy}
              onClick={() => setSelected("")}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              disabled={busy || !reason.trim()}
            >
              Revoke
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

type Action =
  | "approve"
  | "reject"
  | "request-payment"
  | "completed"
  | "cancelled";

function SessionWorkspace({
  hotel,
  outlet,
}: {
  hotel: string;
  outlet: string;
}) {
  const base = `hotels/${hotel}/outlets/${outlet}`;

  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reason, setReason] = useState("");

  const [selected, setSelected] =
    useState<CustomerSession | null>(null);

  const [dialog, setDialog] = useState<
    "details" | "participants" | "history" | Action | null
  >(null);

  const options = useSessionData<{ data: SessionOptions }>(
    `${base}/session-workspace/options`,
    revision,
  );

  const stats = useSessionData<{ data: SessionStatistics }>(
    `${base}/session-workspace/statistics`,
    revision,
  );

  const params = new URLSearchParams({
    page: String(page),
  });

  if (status) params.set("status", status);

  const sessions = useSessionData<
    SessionPage<CustomerSession>
  >(`${base}/customer-sessions?${params}`, revision);

  const selectedPath = selected
    ? `${base}/customer-sessions/${selected.public_id}`
    : "";

  const details = useSessionData<{
    data: CustomerSession;
  }>(
    selected && dialog === "details"
      ? selectedPath
      : null,
    revision,
  );

  const config = options.data?.data.configuration;

  const permissions = options.data?.data.permissions ?? {};

  const can = (permission: string) =>
    permissions[`customer-sessions.${permission}`] === true;

  const statistics = stats.data?.data;

  function refresh() {
    setRevision((value) => value + 1);
  }

  function close() {
    if (busy) return;

    setDialog(null);
    setSelected(null);
    setReason("");
    setError("");
  }

  function open(
    session: CustomerSession,
    action: typeof dialog,
  ) {
    setSelected(session);
    setDialog(action);
    setReason("");
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selected || !dialog || busy) return;

    let endpoint = "";
    let permission = "";
    let payload: Record<string, string> = {};

    if (dialog === "approve") {
      endpoint = "approve";
      permission = "approve";
    }

    if (dialog === "reject") {
      endpoint = "reject";
      permission = "reject";
      payload = { reason: reason.trim() };
    }

    if (dialog === "request-payment") {
      endpoint = "request-payment";
      permission = "payment.request";
    }

    if (dialog === "completed" || dialog === "cancelled") {
      endpoint = "close";

      permission = dialog === "completed"
        ? "complete"
        : "cancel";

      payload = {
        status: dialog,
        reason: reason.trim(),
      };
    }

    if (
      !endpoint ||
      !can(permission) ||
      ("reason" in payload && !payload.reason)
    ) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await sessionRequest(
        `${selectedPath}/${endpoint}`,
        "POST",
        payload,
      );

      setDialog(null);
      setSelected(null);
      setReason("");
      setNotice("Customer session updated successfully.");
      refresh();

    } catch (cause) {
      setError(errorMessage(cause));

    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <Feedback error={options.error} />
      <Feedback error={stats.error} />
      <Feedback error={sessions.error} />

      {options.loading && <Loading />}

      {options.data && (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[
              {
                label: "Pending approval",
                value: statistics?.pending_sessions,
                icon: Clock,
                color: "bg-amber-50 text-amber-600",
              },
              {
                label: "Active sessions",
                value: statistics?.active_sessions,
                icon: Users,
                color: "bg-emerald-50 text-emerald-600",
              },
              {
                label: "Payment pending",
                value: statistics?.payment_pending_sessions,
                icon: Wallet,
                color: "bg-indigo-50 text-[#575bd5]",
              },
              {
                label: "Completed sessions",
                value: statistics?.completed_sessions,
                icon: CheckCircle2,
                color: "bg-sky-50 text-sky-600",
              },
            ].map((item) => (
              <article key={item.label} className={card}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500 sm:text-sm">
                    {item.label}
                  </p>

                  <span className={`rounded-xl p-2 ${item.color}`}>
                    <item.icon size={19} />
                  </span>
                </div>

                <p className="mt-3 text-3xl font-bold">
                  {item.value ?? "—"}
                </p>
              </article>
            ))}
          </div>

          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  Customer session directory
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {options.data.data.outlet.name}
                </p>
              </div>

              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={refresh}
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {["", ...(config?.statuses ?? [])].map((item) => (
                <button
                  type="button"
                  key={item || "all"}
                  className={status === item ? primary : button}
                  disabled={busy}
                  onClick={() => {
                    setStatus(item);
                    setPage(1);
                  }}
                >
                  {item ? title(item) : "All sessions"}
                </button>
              ))}
            </div>

            {notice && (
              <p
                role="status"
                className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"
              >
                {notice}
              </p>
            )}

            {sessions.loading && <Loading />}

            {sessions.data?.data.length === 0 && (
              <div className="py-14 text-center">
                <Users
                  size={44}
                  className="mx-auto text-slate-300"
                />

                <h3 className="mt-4 font-semibold">
                  No customer sessions
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                  Customer sessions will appear here when customers start a valid dining session.
                </p>
              </div>
            )}

            <div className="mt-4 divide-y divide-slate-100">
              {sessions.data?.data.map((session) => {
                const pending = session.status === "pending";

                const live =
                  config?.live_statuses.includes(session.status) ??
                  false;

                const transitions =
                  config?.transitions[session.status] ?? [];

                return (
                  <article
                    key={session.public_id}
                    className="flex flex-col gap-3 py-4 xl:flex-row xl:items-center"
                  >
                    <div className="flex flex-1 items-center gap-3">
                      <span className="rounded-xl bg-indigo-50 p-3 text-[#575bd5]">
                        <Armchair size={24} />
                      </span>

                      <div className="min-w-0">
                        <h3 className="font-semibold">
                          {sessionName(session)}
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          {session.guest_count ?? "—"} guests
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {date(session.requested_at)}
                        </p>
                      </div>
                    </div>

                    <div className="xl:w-36">
                      <Status status={session.status} />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={button}
                        onClick={() => open(session, "details")}
                      >
                        View
                      </button>

                      {pending && can("approve") && (
                        <button
                          type="button"
                          className={primary}
                          onClick={() => open(session, "approve")}
                        >
                          Approve
                        </button>
                      )}

                      {pending && can("reject") && (
                        <button
                          type="button"
                          className={`${button} text-red-600`}
                          onClick={() => open(session, "reject")}
                        >
                          Reject
                        </button>
                      )}

                      {session.status === "active" &&
                        can("payment.request") && (
                          <button
                            type="button"
                            className={button}
                            onClick={() => open(session, "request-payment")}
                          >
                            <Wallet size={16} />
                            Request payment
                          </button>
                        )}

                      {live &&
                        transitions.includes("completed") &&
                        can("complete") && (
                          <button
                            type="button"
                            className={button}
                            onClick={() => open(session, "completed")}
                          >
                            Complete
                          </button>
                        )}

                      {transitions.includes("cancelled") &&
                        can("cancel") && (
                          <button
                            type="button"
                            className={`${button} text-red-600`}
                            onClick={() => open(session, "cancelled")}
                          >
                            <Ban size={16} />
                            Cancel
                          </button>
                        )}

                      {can("participants.view") && (
                        <button
                          type="button"
                          className={button}
                          onClick={() => open(session, "participants")}
                        >
                          <Users size={16} />
                          Participants
                        </button>
                      )}

                      {can("history.view") && (
                        <button
                          type="button"
                          className={button}
                          onClick={() => open(session, "history")}
                        >
                          <History size={16} />
                          History
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            <Pager
              page={page}
              last={sessions.data?.meta.last_page ?? 1}
              change={setPage}
            />
          </section>
        </>
      )}

      {selected && dialog === "details" && (
        <Modal heading="Customer session details" close={close}>
          <Feedback error={details.error} />

          {details.loading && <Loading />}

          {details.data && (
            <>
              <h3 className="text-xl font-semibold">
                {sessionName(details.data.data)}
              </h3>

              <Status status={details.data.data.status} />

              <dl className="grid grid-cols-2 gap-4 text-sm">
                {[
                  ["Guest count", details.data.data.guest_count ?? "—"],
                  ["Source", title(details.data.data.source ?? "unknown")],
                  ["Requested", date(details.data.data.requested_at)],
                  ["Started", date(details.data.data.started_at)],
                  ["Payment requested", date(details.data.data.payment_requested_at)],
                  ["Closed", date(details.data.data.closed_at)],
                ].map(([label, value]) => (
                  <div key={String(label)}>
                    <dt className="text-xs text-slate-500">
                      {label}
                    </dt>

                    <dd className="mt-1 font-medium">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

              {details.data.data.closure_reason && (
                <p className="rounded-xl bg-slate-50 p-3 text-sm">
                  {details.data.data.closure_reason}
                </p>
              )}
            </>
          )}
        </Modal>
      )}

      {selected && dialog === "history" && (
        <Modal heading="Customer session history" close={close}>
          <HistoryPanel path={selectedPath} />
        </Modal>
      )}

      {selected && dialog === "participants" && (
        <Modal heading="Session participants" close={close}>
          <ParticipantsPanel
            path={selectedPath}
            permissions={permissions}
            live={config?.live_statuses.includes(selected.status) ?? false}
            changed={refresh}
          />
        </Modal>
      )}

      {selected &&
        dialog &&
        ["approve", "reject", "request-payment", "completed", "cancelled"].includes(dialog) && (
          <Modal
            heading={`${title(dialog.replaceAll("-", " "))} session`}
            close={close}
            busy={busy}
          >
            <form
              onSubmit={submit}
              className="space-y-4"
            >
              <Feedback error={error} />

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="font-semibold">
                  {sessionName(selected)}
                </p>

                <div className="mt-2">
                  <Status status={selected.status} />
                </div>
              </div>

              {(dialog === "completed" || dialog === "cancelled") && (
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                  Financial clearance and session closure rules will be verified by the backend.
                </p>
              )}

              {["reject", "completed", "cancelled"].includes(dialog) && (
                <label className="grid gap-2 text-sm font-medium">
                  Reason *

                  <textarea
                    className={input}
                    value={reason}
                    maxLength={1000}
                    rows={4}
                    required
                    disabled={busy}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </label>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className={button}
                  onClick={close}
                  disabled={busy}
                >
                  Back
                </button>

                <button
                  type="submit"
                  className={primary}
                  disabled={busy}
                >
                  {busy ? "Processing..." : "Confirm"}
                </button>
              </div>
            </form>
          </Modal>
        )}
    </div>
  );
}

function OutletSelection({ hotel }: { hotel: string }) {
  const [outlet, setOutlet] = useState("");
  const [page, setPage] = useState(1);

  const outlets = useSessionData<SessionPage<SessionOutlet>>(
    `hotels/${hotel}/session-workspace/outlets?page=${page}`,
  );

  const selected = outlets.data?.data.find(
    (item) => item.public_id === outlet,
  );

  return (
    <div className="space-y-5">
      <section className={card}>
        <label className="grid gap-2 text-sm font-semibold">
          <span className="flex items-center gap-2">
            <Store size={18} className="text-[#575bd5]" />
            Outlet workspace
          </span>

          <select
            className={input}
            value={outlet}
            disabled={outlets.loading}
            onChange={(event) => setOutlet(event.target.value)}
          >
            <option value="">
              {outlets.loading
                ? "Loading outlets..."
                : "Select outlet"}
            </option>

            {outlets.data?.data.map((item) => (
              <option
                key={item.public_id}
                value={item.public_id}
              >
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <Feedback error={outlets.error} />

        <Pager
          page={page}
          last={outlets.data?.meta.last_page ?? 1}
          change={(value) => {
            setOutlet("");
            setPage(value);
          }}
        />
      </section>

      {selected ? (
        <SessionWorkspace
          key={`${hotel}:${outlet}`}
          hotel={hotel}
          outlet={outlet}
        />
      ) : (
        <section className={`${card} py-12 text-center`}>
          <Users
            size={42}
            className="mx-auto text-slate-300"
          />

          <h3 className="mt-3 font-semibold">
            Select an outlet
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            View and manage its customer sessions.
          </p>
        </section>
      )}
    </div>
  );
}

export default function SessionManagement() {
  const [hotel, setHotel] = useState("");
  const [page, setPage] = useState(1);

  const hotels = useData<Page<RecordRow>>(
    query("auth/hotels", { page }),
  );

  const selectedHotel =
    hotel || hotels.data?.selected_hotel || "";

  const chosen = hotels.data?.data.find(
    (item) => item.id === selectedHotel,
  );

  return (
    <div className="space-y-5 pb-8">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#575bd5]">
            Restaurant operations
          </p>

          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
            Customer Sessions
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage dining sessions, customer approvals and participants.
          </p>
        </div>

        <span className="rounded-2xl bg-indigo-50 p-4 text-[#575bd5]">
          <Users size={30} />
        </span>
      </header>

      <section className={card}>
        <label className="grid gap-2 text-sm font-semibold">
          <span className="flex items-center gap-2">
            <Building2
              size={18}
              className="text-[#575bd5]"
            />
            Property workspace
          </span>

          <select
            className={input}
            value={chosen?.id ?? ""}
            onChange={(event) =>
              setHotel(event.target.value)
            }
          >
            <option value="">
              Select property
            </option>

            {hotels.data?.data.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <Pager
          page={page}
          last={hotels.data?.meta.last_page ?? 1}
          change={(value) => {
            setHotel("");
            setPage(value);
          }}
        />
      </section>

      {chosen && (
        <OutletSelection
          key={chosen.id}
          hotel={chosen.id}
        />
      )}
    </div>
  );
}
