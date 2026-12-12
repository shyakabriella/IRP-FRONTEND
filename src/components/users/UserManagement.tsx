"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";

import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  ShieldCheck,
  LockKeyhole,
  Pencil,
  Eye,
  EyeOff,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  X,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

import type {
  UserAccount,
  UserAccountPage,
  UserAccountResponse,
} from "@/types/user-account";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#575bd5] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#484cba] disabled:cursor-not-allowed disabled:opacity-50";

const secondary =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100";

type FieldErrors = Record<string, string[]>;

class RequestError extends Error {
  constructor(
    message: string,
    public fields: FieldErrors = {},
  ) {
    super(message);
  }
}

async function request<T>(
  path = "",
  method = "GET",
  body?: Record<string, string>,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api/users${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    signal,
    headers: body
      ? { "Content-Type": "application/json" }
      : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401) {
    window.location.replace("/login");
    throw new RequestError("Your session has expired.");
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new RequestError(
      payload?.message ?? "The request failed.",
      payload?.errors ?? {},
    );
  }

  return payload as T;
}

function formatDate(value: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      });
}

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => Array.from(word)[0] ?? "")
      .join("")
      .toUpperCase() || "U"
  );
}

function Status({ status }: { status: UserAccount["status"] }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        status === "active"
          ? "bg-emerald-50 text-emerald-700"
          : "bg-red-50 text-red-700"
      }`}
    >
      {status === "active" ? "Active" : "Suspended"}
    </span>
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

function FieldError({
  fields,
  name,
}: {
  fields: FieldErrors;
  name: string;
}) {
  if (!fields[name]?.length) return null;

  return (
    <span className="text-xs text-red-700">
      {fields[name][0]}
    </span>
  );
}

export default function UserManagement({
  currentUserId,
}: {
  currentUserId: number;
}) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);

  const [directory, setDirectory] = useState<{
    key: string;
    data?: UserAccountPage;
    error?: string;
  }>({ key: "" });

  const [form, setForm] = useState<UserAccount | "new" | null>(
    null,
  );

  const [selected, setSelected] = useState<number | null>(
    null,
  );

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);

  const params = new URLSearchParams({
    page: String(page),
    per_page: "20",
  });

  if (search) params.set("search", search);
  if (status) params.set("status", status);

  const path = `?${params.toString()}`;
  const key = `${path}:${revision}`;

  useEffect(() => {
    const controller = new AbortController();

    request<UserAccountPage>(
      path,
      "GET",
      undefined,
      controller.signal,
    ).then(
      (data) => {
        if (!controller.signal.aborted) {
          setDirectory({ key, data });
        }
      },
      (cause) => {
        if (!controller.signal.aborted) {
          setDirectory({
            key,
            error:
              cause instanceof Error
                ? cause.message
                : "Unable to load accounts.",
          });
        }
      },
    );

    return () => controller.abort();
  }, [path, key]);

  const current = directory.key === key ? directory : null;
  const data = current?.data;
  const loading = !current;

  function refresh() {
    setRevision((value) => value + 1);
  }

  function saved(message: string) {
    setForm(null);
    setNotice(message);
    setError("");
    refresh();
  }

  async function changeStatus(account: UserAccount) {
    if (busy !== null) return;

    if (
      account.is_platform_account ||
      account.id === currentUserId
    ) {
      return;
    }

    const action =
      account.status === "active" ? "suspend" : "activate";

    const message =
      action === "suspend"
        ? `Suspend ${account.name}? All active API sessions will be revoked. Existing roles and memberships will be retained.`
        : `Reactivate ${account.name}? Existing memberships and role grants may become effective again.`;

    if (!window.confirm(message)) return;

    setBusy(account.id);
    setError("");
    setNotice("");

    try {
      await request<UserAccountResponse>(
        `/${account.id}/${action}`,
        "PATCH",
      );

      setNotice(
        action === "suspend"
          ? "Account suspended. All API sessions revoked."
          : "Account reactivated.",
      );

      refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Account status update failed.",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#575bd5]">
            Administration
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Users &amp; Access
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage secure login accounts and account lifecycle.
          </p>
        </div>

        <button
          type="button"
          className={primary}
          onClick={() => {
            setError("");
            setNotice("");
            setForm("new");
          }}
        >
          <UserPlus size={18} />
          Create user
        </button>
      </div>

      <Feedback
        error={error || current?.error}
        notice={notice}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">
              {search || status
                ? "Matching accounts"
                : "Registered accounts"}
            </span>

            <span className="rounded-xl bg-indigo-50 p-3 text-[#575bd5]">
              <Users size={22} />
            </span>
          </div>

          <p className="text-3xl font-bold text-slate-900">
            {data?.meta.total ?? "—"}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Live account directory
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-indigo-50 p-3 text-[#575bd5]">
              <ShieldCheck size={22} />
            </span>

            <div>
              <h2 className="font-semibold text-slate-900">
                Access management
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Accounts and role assignments are managed separately.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/organizations" className={secondary}>
              Organizations
            </Link>

            <Link href="/hotels" className={secondary}>
              Hotel memberships
            </Link>
          </div>
        </section>
      </div>

      {form !== null && (
        <AccountForm
          key={form === "new" ? "new" : form.id}
          account={form === "new" ? undefined : form}
          cancel={() => setForm(null)}
          saved={saved}
        />
      )}

      {selected !== null && (
        <AccountDetails
          key={`${selected}:${revision}`}
          id={selected}
          close={() => setSelected(null)}
        />
      )}

      <section className="rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-4 sm:p-5">
          <h2 className="font-semibold text-slate-900">
            Account directory
          </h2>

          <form
            className="mt-4 flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setSearch(searchInput.trim());
              refresh();
            }}
          >
            <div className="relative min-w-[180px] flex-1">
              <Search
                size={17}
                className="absolute left-3 top-3 text-slate-400"
              />

              <input
                className={`${input} pl-10`}
                aria-label="Search user accounts"
                placeholder="Search name or email..."
                value={searchInput}
                maxLength={100}
                onChange={(event) =>
                  setSearchInput(event.target.value)
                }
              />
            </div>

            <select
              className={`${input} sm:w-auto`}
              aria-label="Account status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>

            <button className={secondary} type="submit">
              Search
            </button>

            <button
              type="button"
              className={secondary}
              onClick={refresh}
              aria-label="Refresh account directory"
            >
              <RefreshCw size={17} />
            </button>
          </form>
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
            <LoaderCircle
              className="animate-spin"
              size={20}
            />
            Loading user accounts...
          </div>
        )}

        {data && data.data.length === 0 && (
          <div className="p-12 text-center">
            <Users
              size={36}
              className="mx-auto text-slate-300"
            />

            <p className="mt-3 font-medium text-slate-700">
              No matching accounts
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Create an account or change the search filters.
            </p>
          </div>
        )}

        {data && data.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Account</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Password</th>
                  <th className="px-5 py-3">Last login</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {data.data.map((account) => {
                  const protectedAccount =
                    account.is_platform_account ||
                    account.id === currentUserId;

                  return (
                    <tr
                      key={account.id}
                      className="hover:bg-slate-50/60"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-[#575bd5]">
                            {initials(account.name)}
                          </div>

                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800">
                              {account.name}
                            </p>

                            <p className="break-all text-xs text-slate-500">
                              {account.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {account.is_platform_account ? (
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck size={15} />
                            Platform
                          </span>
                        ) : (
                          "Standard"
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <Status status={account.status} />
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-600">
                        {account.must_change_password
                          ? "Change required"
                          : "Configured"}
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        {formatDate(account.last_login_at)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="View account"
                            aria-label={`View ${account.name}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-[#575bd5]"
                            onClick={() =>
                              setSelected(account.id)
                            }
                          >
                            <Eye size={17} />
                          </button>

                          {protectedAccount ? (
                            <span
                              title="Protected account"
                              className="inline-flex items-center gap-1 px-2 text-xs text-slate-400"
                            >
                              <LockKeyhole size={15} />
                              Protected
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                title="Edit account"
                                aria-label={`Edit ${account.name}`}
                                className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-[#575bd5]"
                                onClick={() =>
                                  setForm(account)
                                }
                              >
                                <Pencil size={17} />
                              </button>

                              <button
                                type="button"
                                disabled={busy !== null}
                                title={
                                  account.status === "active"
                                    ? "Suspend account"
                                    : "Activate account"
                                }
                                aria-label={
                                  account.status === "active"
                                    ? `Suspend ${account.name}`
                                    : `Activate ${account.name}`
                                }
                                className={`rounded-lg p-2 disabled:opacity-40 ${
                                  account.status === "active"
                                    ? "text-red-600 hover:bg-red-50"
                                    : "text-emerald-600 hover:bg-emerald-50"
                                }`}
                                onClick={() =>
                                  changeStatus(account)
                                }
                              >
                                {busy === account.id ? (
                                  <LoaderCircle
                                    size={17}
                                    className="animate-spin"
                                  />
                                ) : account.status === "active" ? (
                                  <UserX size={17} />
                                ) : (
                                  <UserCheck size={17} />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {data && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 text-sm">
            <p className="text-slate-500">
              {data.meta.total} accounts · Page{" "}
              {data.meta.current_page} of{" "}
              {data.meta.last_page}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                className={secondary}
                disabled={data.meta.current_page <= 1}
                onClick={() =>
                  setPage(data.meta.current_page - 1)
                }
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <button
                type="button"
                className={secondary}
                disabled={
                  data.meta.current_page >= data.meta.last_page
                }
                onClick={() =>
                  setPage(data.meta.current_page + 1)
                }
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function AccountForm({
  account,
  cancel,
  saved,
}: {
  account?: UserAccount;
  cancel: () => void;
  saved: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<FieldErrors>({});

  async function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (busy) return;

    const form = event.currentTarget;
    const values = new FormData(form);

    const body: Record<string, string> = {
      name: String(values.get("name") ?? "").trim(),
    };

    setError("");
    setFields({});

    if (!body.name) {
      setFields({ name: ["Full name is required."] });
      return;
    }

    if (!account) {
      body.email = String(values.get("email") ?? "")
        .trim()
        .toLowerCase();

      body.password = String(
        values.get("password") ?? "",
      );

      body.password_confirmation = String(
        values.get("password_confirmation") ?? "",
      );

      if (
        body.password.length < 12 ||
        body.password.length > 64 ||
        new TextEncoder().encode(body.password).length > 72
      ) {
        setFields({
          password: [
            "Use 12–64 characters and no more than 72 bytes.",
          ],
        });

        return;
      }

      if (body.password !== body.password_confirmation) {
        setFields({
          password_confirmation: [
            "The passwords do not match.",
          ],
        });

        return;
      }
    }

    setBusy(true);

    try {
      await request<UserAccountResponse>(
        account ? `/${account.id}` : "",
        account ? "PATCH" : "POST",
        body,
      );

      form.reset();

      saved(
        account
          ? "User profile updated."
          : "Account created. Assign organization and hotel memberships before granting operational access.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to save this account.",
      );

      if (cause instanceof RequestError) {
        setFields(cause.fields);
      }
    } finally {
      delete body.password;
      delete body.password_confirmation;
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-indigo-100 bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {account ? "Edit user account" : "Create user account"}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {account
              ? "Update the account holder's name."
              : "Register a secure login account."}
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          aria-label="Close account form"
          onClick={cancel}
        >
          <X size={20} />
        </button>
      </div>

      <div className="mt-4">
        <Feedback error={error} />
      </div>

      <form
        method="post"
        autoComplete="off"
        onSubmit={submit}
        className="mt-5"
      >
        <fieldset
          disabled={busy}
          className="grid gap-4 sm:grid-cols-2"
        >
          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            Full name *
            <input
              name="name"
              className={input}
              required
              maxLength={255}
              defaultValue={account?.name}
              placeholder="Enter full name"
            />
            <FieldError fields={fields} name="name" />
          </label>

          {account ? (
            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
              Email address
              <input
                className={`${input} bg-slate-50`}
                readOnly
                value={account.email}
              />
              <span className="text-xs font-normal text-slate-500">
                Authentication email is protected.
              </span>
            </label>
          ) : (
            <>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                Email address *
                <input
                  name="email"
                  type="email"
                  className={input}
                  required
                  maxLength={255}
                  placeholder="name@example.com"
                />
                <FieldError fields={fields} name="email" />
              </label>

              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                Temporary password *
                <span className="relative">
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    className={`${input} pr-12`}
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={64}
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    className="absolute right-3 top-3 text-slate-500"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </span>
                <FieldError fields={fields} name="password" />
              </label>

              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                Confirm password *
                <input
                  name="password_confirmation"
                  type="password"
                  className={input}
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={64}
                />
                <FieldError
                  fields={fields}
                  name="password_confirmation"
                />
              </label>

              <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-xs text-slate-600 sm:col-span-2">
                <p className="font-semibold text-slate-800">
                  Password security requirements
                </p>

                <p>
                  At least 12 characters, including uppercase,
                  lowercase, numbers and symbols.
                </p>

                <p className="flex items-start gap-2">
                  <LockKeyhole
                    size={15}
                    className="shrink-0 text-[#575bd5]"
                  />
                  Password change is mandatory on first login.
                </p>

                <p>
                  New accounts have no automatic roles,
                  permissions or property access.
                </p>

                <p>
                  Deliver temporary credentials privately to
                  the account holder.
                </p>
              </div>
            </>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
            <button
              type="button"
              className={secondary}
              onClick={cancel}
            >
              Cancel
            </button>

            <button
              type="submit"
              className={primary}
            >
              {busy && (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              )}

              {busy
                ? "Saving..."
                : account
                  ? "Save changes"
                  : "Create account"}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}

function AccountDetails({
  id,
  close,
}: {
  id: number;
  close: () => void;
}) {
  const [result, setResult] = useState<{
    account?: UserAccount;
    error?: string;
  }>({});

  useEffect(() => {
    const controller = new AbortController();

    request<UserAccountResponse>(
      `/${id}`,
      "GET",
      undefined,
      controller.signal,
    ).then(
      (response) => {
        if (!controller.signal.aborted) {
          setResult({ account: response.data });
        }
      },
      (cause) => {
        if (!controller.signal.aborted) {
          setResult({
            error:
              cause instanceof Error
                ? cause.message
                : "Unable to load account.",
          });
        }
      },
    );

    return () => controller.abort();
  }, [id]);

  const account = result.account;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Account details
        </h2>

        <button
          type="button"
          aria-label="Close account details"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          onClick={close}
        >
          <X size={20} />
        </button>
      </div>

      <Feedback error={result.error} />

      {!account && !result.error && (
        <p className="py-5 text-sm text-slate-500">
          Loading account information...
        </p>
      )}

      {account && (
        <>
          <div className="my-5 flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-indigo-50 font-semibold text-[#575bd5]">
              {initials(account.name)}
            </div>

            <div>
              <p className="font-semibold">
                {account.name}
              </p>

              <p className="break-all text-sm text-slate-500">
                {account.email}
              </p>
            </div>

            <Status status={account.status} />
          </div>

          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Account ID", String(account.id)],
              [
                "Account type",
                account.is_platform_account
                  ? "Protected platform account"
                  : "Standard account",
              ],
              [
                "Password change",
                account.must_change_password
                  ? "Required"
                  : "Not currently required",
              ],
              [
                "Email verification",
                account.email_verified_at
                  ? formatDate(account.email_verified_at)
                  : "Not verified",
              ],
              [
                "Registered",
                formatDate(account.created_at),
              ],
              [
                "Last login",
                formatDate(account.last_login_at),
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl bg-slate-50 p-3"
              >
                <dt className="text-xs text-slate-500">
                  {label}
                </dt>

                <dd className="mt-1 font-medium text-slate-800">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 rounded-xl border border-slate-200 p-4">
            <h3 className="font-medium">
              Membership and role assignments
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Manage this account&apos;s access through the
              appropriate organization and hotel membership pages.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/organizations"
                className={secondary}
              >
                Organizations
              </Link>

              <Link href="/hotels" className={secondary}>
                Hotels
              </Link>

              <Link href="/roles" className={secondary}>
                Roles
              </Link>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
