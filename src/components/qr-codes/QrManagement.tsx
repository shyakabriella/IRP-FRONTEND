"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import Image from "next/image";
import Link from "next/link";

import {
  QrCode,
  Building2,
  Store,
  Armchair,
  Search,
  RefreshCw,
  Download,
  Printer,
  Eye,
  History,
  Ban,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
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
  qrRequest,
  qrImage,
  qrUrl,
  downloadQr,
} from "@/modules/qr-codes/services/qr-api";

import type {
  QrPage,
  QrOutlet,
  QrTable,
  QrOptions,
  QrStatistics,
  QrHistoryPage,
} from "@/types/qr-codes";

const card =
  "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#575bd5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#484cba] disabled:cursor-not-allowed disabled:opacity-50";

const danger =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50";

function message(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to complete this operation.";
}

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
}

function useQrData<T>(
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

    qrRequest<T>(path, "GET", undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ path, revision, data });
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({
            path,
            revision,
            error: message(error),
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
  if (!error) return null;

  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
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
      Loading...
    </div>
  );
}

function Pagination({
  page,
  last,
  change,
  disabled = false,
}: {
  page: number;
  last: number;
  change: (page: number) => void;
  disabled?: boolean;
}) {
  if (last <= 1) return null;

  return (
    <div className="flex items-center justify-between gap-2 pt-3">
      <button
        type="button"
        className={button}
        disabled={disabled || page <= 1}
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
        disabled={disabled || page >= last}
        onClick={() => change(page + 1)}
      >
        Next
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

function Modal({
  title,
  children,
  close,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  busy?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">
            {title}
          </h2>

          <button
            type="button"
            className={button}
            onClick={close}
            disabled={busy}
            aria-label="Close dialog"
          >
            <X size={17} />
          </button>
        </header>

        <div className="space-y-4 p-5">
          {children}
        </div>
      </section>
    </div>
  );
}

function QrPreview({
  path,
  table,
  close,
}: {
  path: string;
  table: QrTable;
  close: () => void;
}) {
  const [image, setImage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    let objectUrl = "";

    qrImage(path, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;

        objectUrl = URL.createObjectURL(blob);

        setImage(objectUrl);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(message(cause));
        }
      });

    return () => {
      controller.abort();

      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  return (
    <Modal title="QR code preview" close={close}>
      <Feedback error={error} />

      {!image && !error && <Loading />}

      {image && (
        <div className="space-y-3 text-center">
          <div className="mx-auto max-w-xs rounded-2xl border border-slate-200 bg-white p-4">
            <Image
              src={image}
              alt={`Ordering QR code for ${table.name}`}
              width={600}
              height={600}
              unoptimized
              className="h-auto w-full"
            />

            <h3 className="mt-3 text-xl font-bold">
              {table.name}
            </h3>

            <p className="mt-1 font-semibold text-[#575bd5]">
              SCAN TO ORDER
            </p>

            <p className="mt-2 text-xs text-slate-500">
              Powered by ASHBHUB IRP
            </p>
          </div>

          <a
            href={image}
            download={`${table.code}.svg`}
            className={primary}
          >
            <Download size={17} />
            Download QR code
          </a>
        </div>
      )}
    </Modal>
  );
}

function HistoryDialog({
  path,
  table,
  close,
}: {
  path: string;
  table: QrTable;
  close: () => void;
}) {
  const [page, setPage] = useState(1);

  const history = useQrData<QrHistoryPage>(
    `${path}/history?page=${page}`,
  );

  return (
    <Modal title={`QR history — ${table.name}`} close={close}>
      <Feedback error={history.error} />

      {history.loading && <Loading />}

      {history.data?.data.data.length === 0 && (
        <p className="text-sm text-slate-500">
          No QR management history found.
        </p>
      )}

      {history.data?.data.data.map((entry) => (
        <div
          key={entry.id}
          className="rounded-xl border border-slate-200 p-4"
        >
          <div className="flex justify-between gap-3">
            <span className="font-semibold capitalize">
              {entry.action}
            </span>

            <span className="text-xs text-slate-500">
              Version {entry.version}
            </span>
          </div>

          <p className="mt-2 text-xs text-slate-500">
            {formatDate(entry.created_at)}
          </p>

          {entry.performed_by &&
            typeof entry.performed_by === "object" && (
              <p className="mt-1 text-sm">
                By {entry.performed_by.name}
              </p>
            )}

          {entry.reason && (
            <p className="mt-2 text-sm text-slate-600">
              {entry.reason}
            </p>
          )}
        </div>
      ))}

      <Pagination
        page={page}
        last={history.data?.data.last_page ?? 1}
        change={setPage}
      />
    </Modal>
  );
}

type Dialog = {
  type: "preview" | "history" | "regenerate" | "revoke";
  table: QrTable;
};

function QrWorkspace({
  hotel,
  outlet,
}: {
  hotel: string;
  outlet: string;
}) {
  const base = `hotels/${hotel}/outlets/${outlet}`;

  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [reason, setReason] = useState("");

  const options = useQrData<{ data: QrOptions }>(
    `${base}/qr-workspace/options`,
    revision,
  );

  const stats = useQrData<{ data: QrStatistics }>(
    `${base}/qr-workspace/statistics`,
    revision,
  );

  const params = new URLSearchParams({
    page: String(page),
    per_page: "20",
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  const list = useQrData<QrPage<QrTable>>(
    `${base}/qr-workspace/tables?${params}`,
    revision,
  );

  const rows = list.data?.data ?? [];

  const can = (permission: string) =>
    options.data?.data.permissions[permission] === true;

  const limit = Math.min(
    options.data?.data.maximum_bulk_generation ?? 100,
    100,
  );

  const available = rows.filter(
    (row) => row.generation_enabled && !row.qr_code,
  );

  const visibleSelection = selected.filter(
    (id) => available.some((row) => row.public_id === id),
  );

  function tablePath(table: QrTable) {
    return `${base}/tables/${table.public_id}/qr-code`;
  }

  function refresh() {
    setSelected([]);
    setRevision((value) => value + 1);
  }

  async function mutate(
    path: string,
    data: object,
    success: string,
  ) {
    if (busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await qrRequest(path, "POST", data);

      setNotice(success);
      setDialog(null);
      setReason("");
      refresh();

    } catch (cause) {
      setError(message(cause));

    } finally {
      setBusy(false);
    }
  }

  function generate(table: QrTable) {
    if (
      !can("qr-codes.generate") ||
      !table.generation_enabled ||
      table.qr_code
    ) return;

    if (!window.confirm(
      `Generate a QR code for ${table.name}?`,
    )) return;

    void mutate(
      `${tablePath(table)}/generate`,
      {},
      `QR code generated for ${table.name}.`,
    );
  }

  function bulkGenerate() {
    if (
      !can("qr-codes.bulk-generate") ||
      !visibleSelection.length ||
      visibleSelection.length > limit
    ) return;

    if (!window.confirm(
      `Generate QR codes for ${visibleSelection.length} tables?`,
    )) return;

    void mutate(
      `${base}/qr-codes/bulk`,
      { tables: visibleSelection },
      `${visibleSelection.length} QR codes generated successfully.`,
    );
  }

  async function download(table: QrTable) {
    if (
      !can("qr-codes.download") ||
      !table.qr_code?.is_active
    ) return;

    setError("");

    try {
      await downloadQr(
        tablePath(table),
        `${table.name}-qr`,
      );
    } catch (cause) {
      setError(message(cause));
    }
  }

  function openDialog(
    type: Dialog["type"],
    table: QrTable,
  ) {
    setReason("");
    setError("");
    setDialog({ type, table });
  }

  function confirmAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !dialog ||
      !reason.trim() ||
      !["regenerate", "revoke"].includes(dialog.type) ||
      !can(`qr-codes.${dialog.type}`)
    ) return;

    void mutate(
      `${tablePath(dialog.table)}/${dialog.type}`,
      { reason: reason.trim() },
      `QR code ${dialog.type === "revoke" ? "revoked" : "regenerated"} for ${dialog.table.name}.`,
    );
  }

  const statistics = stats.data?.data;

  return (
    <div className="space-y-5">
      <Feedback error={options.error} />
      <Feedback error={stats.error} />
      <Feedback error={list.error} />

      {options.loading && <Loading />}

      {options.data && (
        <>
          {!options.data.data.outlet.qr_ordering_enabled && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              QR ordering is disabled for this outlet. Enable it in Outlet Management before generating new QR codes.
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[
              {
                label: "Total tables",
                value: statistics?.total_tables,
                icon: Armchair,
                color: "text-[#575bd5] bg-indigo-50",
              },
              {
                label: "Active QR codes",
                value: statistics?.active_qr_codes,
                icon: QrCode,
                color: "text-emerald-600 bg-emerald-50",
              },
              {
                label: "Not generated",
                value: statistics?.without_qr_codes,
                icon: Plus,
                color: "text-amber-600 bg-amber-50",
              },
              {
                label: "Revoked",
                value: statistics?.revoked_qr_codes,
                icon: Ban,
                color: "text-red-600 bg-red-50",
              },
            ].map((item) => (
              <div key={item.label} className={card}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500 sm:text-sm">
                    {item.label}
                  </p>

                  <div className={`rounded-xl p-2 ${item.color}`}>
                    <item.icon size={19} />
                  </div>
                </div>

                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {item.value ?? "—"}
                </p>
              </div>
            ))}
          </div>

          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">
                  Table QR directory
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {options.data.data.outlet.name}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {can("qr-codes.bulk-generate") && (
                  <button
                    type="button"
                    className={primary}
                    onClick={bulkGenerate}
                    disabled={busy || !visibleSelection.length}
                  >
                    <QrCode size={17} />
                    Generate selected ({visibleSelection.length})
                  </button>
                )}

                <button
                  type="button"
                  className={button}
                  onClick={refresh}
                  disabled={busy}
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>
            </div>

            <form
              className="mt-5 flex flex-wrap gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setSelected([]);
                setPage(1);
                setSearch(searchDraft);
              }}
            >
              <div className="relative min-w-[160px] flex-1">
                <Search
                  size={17}
                  className="absolute left-3 top-3.5 text-slate-400"
                />

                <input
                  className={`${input} pl-10`}
                  value={searchDraft}
                  maxLength={100}
                  placeholder="Search table name or code..."
                  aria-label="Search tables"
                  disabled={busy}
                  onChange={(event) =>
                    setSearchDraft(event.target.value)
                  }
                />
              </div>

              <button
                type="submit"
                className={button}
                disabled={busy}
              >
                Search
              </button>
            </form>

            <div className="mt-4 space-y-3">
              <Feedback error={error} />

              {notice && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"
                >
                  <CheckCircle2 size={18} />
                  {notice}
                </div>
              )}
            </div>

            {list.loading && <Loading />}

            {list.data && !rows.length && (
              <div className="py-12 text-center">
                <Armchair
                  size={36}
                  className="mx-auto text-slate-300"
                />

                <h3 className="mt-3 font-semibold">
                  No tables found
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Register restaurant tables before generating QR codes.
                </p>

                <Link
                  href="/tables"
                  className={`${primary} mt-4`}
                >
                  Manage tables
                </Link>
              </div>
            )}

            {!!rows.length && (
              <>
                {can("qr-codes.bulk-generate") && (
                  <label className="mt-5 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#575bd5]"
                      checked={
                        available.length > 0 &&
                        available.every((table) =>
                          visibleSelection.includes(table.public_id)
                        )
                      }
                      disabled={busy || !available.length}
                      onChange={(event) =>
                        setSelected(
                          event.target.checked
                            ? available
                                .slice(0, limit)
                                .map((table) => table.public_id)
                            : [],
                        )
                      }
                    />

                    Select eligible tables on this page
                  </label>
                )}

                <div className="mt-3 divide-y divide-slate-100">
                  {rows.map((table) => {
                    const active = table.qr_code?.is_active === true;

                    const status = !table.qr_code
                      ? "Not generated"
                      : active
                        ? "Active"
                        : "Revoked";

                    return (
                      <article
                        key={table.public_id}
                        className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          {can("qr-codes.bulk-generate") && (
                            <input
                              type="checkbox"
                              aria-label={`Select ${table.name}`}
                              className="h-4 w-4 accent-[#575bd5]"
                              disabled={
                                busy ||
                                !table.generation_enabled ||
                                Boolean(table.qr_code)
                              }
                              checked={visibleSelection.includes(
                                table.public_id,
                              )}
                              onChange={(event) =>
                                setSelected((current) =>
                                  event.target.checked
                                    ? [...current, table.public_id].slice(0, limit)
                                    : current.filter(
                                        (id) => id !== table.public_id
                                      ),
                                )
                              }
                            />
                          )}

                          <div className="rounded-xl bg-indigo-50 p-3 text-[#575bd5]">
                            {table.qr_code
                              ? <QrCode size={24} />
                              : <Armchair size={24} />}
                          </div>

                          <div className="min-w-0">
                            <h3 className="truncate font-semibold text-slate-900">
                              {table.name}
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                              {table.service_area?.name ?? "No service area"}
                              {" · "}
                              {table.capacity} seats
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {table.code}
                            </p>
                          </div>
                        </div>

                        <div className="lg:w-32">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                              !table.qr_code
                                ? "bg-amber-50 text-amber-700"
                                : active
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-700"
                            }`}
                          >
                            {status}
                          </span>

                          {table.qr_code && (
                            <p className="mt-1 text-xs text-slate-400">
                              Version {table.qr_code.version}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!table.qr_code &&
                            can("qr-codes.generate") && (
                              <button
                                type="button"
                                className={primary}
                                disabled={busy || !table.generation_enabled}
                                onClick={() => generate(table)}
                              >
                                <Plus size={16} />
                                Generate
                              </button>
                            )}

                          {active && can("qr-codes.download") && (
                            <>
                              <button
                                type="button"
                                className={button}
                                onClick={() => openDialog("preview", table)}
                                disabled={busy}
                                title="Preview QR code"
                              >
                                <Eye size={16} />
                                Preview
                              </button>

                              <button
                                type="button"
                                className={button}
                                onClick={() => void download(table)}
                                disabled={busy}
                                title="Download SVG"
                                aria-label={`Download QR for ${table.name}`}
                              >
                                <Download size={16} />
                              </button>
                            </>
                          )}

                          {active && can("qr-codes.print") && (
                            <a
                              className={button}
                              href={qrUrl(`${tablePath(table)}/print`)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open printable card"
                              aria-label={`Print QR for ${table.name}`}
                            >
                              <Printer size={16} />
                            </a>
                          )}

                          {table.qr_code && can("qr-codes.regenerate") && (
                            <button
                              type="button"
                              className={button}
                              disabled={busy || !table.generation_enabled}
                              onClick={() => openDialog("regenerate", table)}
                              title="Regenerate QR"
                              aria-label={`Regenerate QR for ${table.name}`}
                            >
                              <RefreshCw size={16} />
                            </button>
                          )}

                          {active && can("qr-codes.revoke") && (
                            <button
                              type="button"
                              className={`${button} text-red-600`}
                              disabled={busy}
                              onClick={() => openDialog("revoke", table)}
                              title="Revoke QR"
                              aria-label={`Revoke QR for ${table.name}`}
                            >
                              <Ban size={16} />
                            </button>
                          )}

                          {table.qr_code && can("qr-codes.history.view") && (
                            <button
                              type="button"
                              className={button}
                              disabled={busy}
                              onClick={() => openDialog("history", table)}
                              title="QR history"
                              aria-label={`QR history for ${table.name}`}
                            >
                              <History size={16} />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                <Pagination
                  page={page}
                  last={list.data?.meta.last_page ?? 1}
                  disabled={busy}
                  change={(value) => {
                    setSelected([]);
                    setPage(value);
                  }}
                />
              </>
            )}
          </section>
        </>
      )}

      {dialog?.type === "preview" && (
        <QrPreview
          key={dialog.table.public_id}
          path={tablePath(dialog.table)}
          table={dialog.table}
          close={() => setDialog(null)}
        />
      )}

      {dialog?.type === "history" && (
        <HistoryDialog
          key={dialog.table.public_id}
          path={tablePath(dialog.table)}
          table={dialog.table}
          close={() => setDialog(null)}
        />
      )}

      {dialog &&
        (dialog.type === "regenerate" ||
          dialog.type === "revoke") && (
          <Modal
            title={`${dialog.type === "revoke" ? "Revoke" : "Regenerate"} QR — ${dialog.table.name}`}
            close={() => setDialog(null)}
            busy={busy}
          >
            <form
              onSubmit={confirmAction}
              className="space-y-4"
            >
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                {dialog.type === "revoke"
                  ? "Customers will no longer be able to use this QR code."
                  : "The previous printed QR code will stop working. Download and print the new version after regeneration."}
              </div>

              <Feedback error={error} />

              <label className="grid gap-2 text-sm font-medium">
                Reason *

                <textarea
                  className={input}
                  value={reason}
                  maxLength={1000}
                  rows={4}
                  required
                  disabled={busy}
                  placeholder="Explain why you are performing this operation."
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>

              <p className="text-right text-xs text-slate-400">
                {reason.length}/1000
              </p>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className={button}
                  disabled={busy}
                  onClick={() => setDialog(null)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={dialog.type === "revoke" ? danger : primary}
                  disabled={busy || !reason.trim()}
                >
                  {busy
                    ? <LoaderCircle size={17} className="animate-spin" />
                    : <CheckCircle2 size={17} />}

                  {dialog.type === "revoke"
                    ? "Revoke QR"
                    : "Regenerate QR"}
                </button>
              </div>
            </form>
          </Modal>
        )}
    </div>
  );
}

function OutletWorkspace({
  hotel,
}: {
  hotel: string;
}) {
  const [outlet, setOutlet] = useState("");
  const [page, setPage] = useState(1);

  const outlets = useQrData<QrPage<QrOutlet>>(
    `hotels/${hotel}/qr-workspace/outlets?page=${page}`,
  );

  const chosen = outlets.data?.data.find(
    (item) => item.public_id === outlet,
  );

  return (
    <div className="space-y-5">
      <section className={card}>
        <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <Store size={18} className="text-[#575bd5]" />
          Outlet workspace
        </label>

        <Feedback error={outlets.error} />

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

        <Pagination
          page={page}
          last={outlets.data?.meta.last_page ?? 1}
          change={(value) => {
            setOutlet("");
            setPage(value);
          }}
        />

        {outlets.data?.data.length === 0 && (
          <p className="mt-3 text-sm text-slate-500">
            No authorized outlets found.
            {" "}
            <Link
              href="/outlets"
              className="font-medium text-[#575bd5]"
            >
              Manage outlets
            </Link>
          </p>
        )}
      </section>

      {chosen ? (
        <QrWorkspace
          key={`${hotel}:${outlet}`}
          hotel={hotel}
          outlet={outlet}
        />
      ) : (
        <div className={`${card} py-12 text-center`}>
          <QrCode
            size={42}
            className="mx-auto text-slate-300"
          />

          <h3 className="mt-3 font-semibold">
            Select a restaurant outlet
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Manage QR codes for its registered tables.
          </p>
        </div>
      )}
    </div>
  );
}

export default function QrManagement() {
  const [hotel, setHotel] = useState("");
  const [page, setPage] = useState(1);

  const hotels = useData<Page<RecordRow>>(
    query("auth/hotels", { page }),
  );

  const selectedHotel = hotel ||
    hotels.data?.selected_hotel ||
    "";

  const chosen = hotels.data?.data.find(
    (item) => item.id === selectedHotel,
  );

  return (
    <div className="space-y-5 pb-8">
      <header className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#575bd5]">
            Restaurant setup
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            QR Code Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Generate, download and manage restaurant table QR codes.
          </p>
        </div>

        <div className="rounded-2xl bg-indigo-50 p-4 text-[#575bd5]">
          <QrCode size={30} />
        </div>
      </header>

      <section className={card}>
        <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <Building2 size={18} className="text-[#575bd5]" />
          Property workspace
        </label>

        <select
          className={input}
          value={chosen?.id ?? ""}
          onChange={(event) => setHotel(event.target.value)}
        >
          <option value="">Select property</option>

          {hotels.data?.data.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        <Pagination
          page={page}
          last={hotels.data?.meta.last_page ?? 1}
          change={(value) => {
            setHotel("");
            setPage(value);
          }}
        />
      </section>

      {chosen ? (
        <OutletWorkspace
          key={chosen.id}
          hotel={chosen.id}
        />
      ) : (
        <div className={`${card} py-12 text-center`}>
          <Building2
            size={40}
            className="mx-auto text-slate-300"
          />

          <h3 className="mt-3 font-semibold">
            Select a property
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Choose a hotel to manage its restaurant QR codes.
          </p>
        </div>
      )}
    </div>
  );
}
