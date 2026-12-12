"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  UserRound,
  MonitorSmartphone,
  History,
  LockKeyhole,
  LogOut,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import type { AuthUser } from "@/types/auth";

interface Device {
  id: number;
  device_name: string;
  created_at: string;
  last_used_at: string | null;
  expires_at: string | null;
  current_device: boolean;
}

interface Activity {
  id: number;
  event: string;
  successful: boolean;
  ip_address: string | null;
  device_name: string | null;
  created_at: string;
}

interface Page<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}

const card =
  "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";

const button =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50";

function date(value: string | null) {
  if (!value) return "Not available";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return "Not available";
  }

  return parsed.toLocaleString("en-GB");
}

async function request<T>(
  path: string,
  method = "GET",
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api/auth/${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });

  if (response.status === 401) {
    window.location.replace("/login");
    throw new Error("Your session has expired.");
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      payload?.message ?? "The request could not be completed.",
    );
  }

  return payload as T;
}

function useCollection<T>(path: string, revision: number) {
  const key = `${path}:${revision}`;

  const [result, setResult] = useState<{
    key: string;
    data?: Page<T>;
    error?: string;
  }>({ key: "" });

  useEffect(() => {
    const controller = new AbortController();

    request<{ data: Page<T> }>(
      path,
      "GET",
      controller.signal,
    ).then(
      (response) => {
        if (!controller.signal.aborted) {
          setResult({ key, data: response.data });
        }
      },
      (error) => {
        if (!controller.signal.aborted) {
          setResult({
            key,
            error: error instanceof Error
              ? error.message
              : "Unable to load records.",
          });
        }
      },
    );

    return () => controller.abort();

  }, [key, path]);

  return result.key === key ? result : { key };
}

function Pagination({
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
    <div className="mt-4 flex items-center justify-end gap-3">
      <button
        className={button}
        disabled={page <= 1}
        onClick={() => change(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
      </button>

      <span className="text-sm text-slate-500">
        Page {page} of {last}
      </span>

      <button
        className={button}
        disabled={page >= last}
        onClick={() => change(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

export default function AccountSecurity({
  user,
}: {
  user: AuthUser;
}) {
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 30_000);

    return () => window.clearInterval(timer);
  }, []);

  const [devicePage, setDevicePage] = useState(1);
  const [activityPage, setActivityPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const devices = useCollection<Device>(
    `sessions?page=${devicePage}`,
    revision,
  );

  const activity = useCollection<Activity>(
    `login-history?page=${activityPage}`,
    revision,
  );

  async function revoke(device: Device) {
    if (busy) return;

    const confirmed = window.confirm(
      device.current_device
        ? "Sign out of your current device?"
        : `Revoke access for ${device.device_name}?`,
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await request<{
        message: string;
        signedOut: boolean;
      }>(`sessions/${device.id}`, "DELETE");

      if (result.signedOut || device.current_device) {
        window.location.replace("/login");
        return;
      }

      setNotice(result.message);
      setDevicePage(1);
      setActivityPage(1);
      setRevision((value) => value + 1);

    } catch (cause) {
      setError(cause instanceof Error
        ? cause.message
        : "Unable to revoke device.");
    } finally {
      setBusy(false);
    }
  }

  async function logoutAll() {
    if (busy) return;

    if (!window.confirm(
      "Sign out of all devices, including this one?",
    )) return;

    setBusy(true);
    setError("");

    try {
      const result = await request<{
        signedOut: boolean;
      }>("logout-all", "POST");

      if (result.signedOut !== true) {
        throw new Error("Session revocation was not confirmed.");
      }

      window.location.replace("/login");

    } catch (cause) {
      setError(cause instanceof Error
        ? cause.message
        : "Unable to sign out all devices.");

      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <ShieldCheck className="text-[#575bd5]" />
            Account &amp; Security
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your personal account and signed-in devices.
          </p>
        </div>

        <button
          className={button}
          disabled={busy}
          onClick={() => setRevision((value) => value + 1)}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div role="status" className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">

        <section className={card}>
          <h2 className="flex items-center gap-2 font-semibold">
            <UserRound size={19} className="text-[#575bd5]" />
            Personal profile
          </h2>

          <dl className="mt-5 space-y-4 text-sm">
            <div>
              <dt className="text-slate-500">Full name</dt>
              <dd className="mt-1 font-medium">{user.name}</dd>
            </div>

            <div>
              <dt className="text-slate-500">Email address</dt>
              <dd className="mt-1 break-all font-medium">{user.email}</dd>
            </div>

            <div>
              <dt className="text-slate-500">Account status</dt>
              <dd className="mt-1 font-medium capitalize text-emerald-700">
                {user.status}
              </dd>
            </div>
          </dl>
        </section>

        <section className={card}>
          <h2 className="flex items-center gap-2 font-semibold">
            <LockKeyhole size={19} className="text-[#575bd5]" />
            Password security
          </h2>

          <p className="my-4 text-sm leading-6 text-slate-500">
            Protect your account with a strong password.
            Changing your password will revoke all existing access tokens.
          </p>

          <Link
            href="/change-password"
            prefetch={false}
            className="inline-flex rounded-lg bg-[#575bd5] px-4 py-2.5 text-sm font-medium text-white"
          >
            Change password
          </Link>
        </section>

      </div>

      <section className={card}>
        <h2 className="flex items-center gap-2 font-semibold">
          <MonitorSmartphone size={20} className="text-[#575bd5]" />
          Device sessions
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Review your recorded device sessions and revoke access.
        </p>

        {devices.error && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {devices.error}
          </p>
        )}

        {!devices.data && !devices.error && (
          <p className="py-6 text-sm text-slate-500">
            Loading devices...
          </p>
        )}

        {devices.data?.data.length === 0 && (
          <p className="py-6 text-sm text-slate-500">
            No device sessions found.
          </p>
        )}

        <div className="mt-4 space-y-3">
          {devices.data?.data.map((device) => {
            const expired = device.expires_at !== null
              && new Date(device.expires_at).getTime() <= currentTime;

            return (
              <div
                key={device.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-100 p-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <MonitorSmartphone
                    size={23}
                    className="mt-1 shrink-0 text-slate-400"
                  />

                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold">
                      {device.device_name}
                    </p>

                    {device.current_device && (
                      <p className="text-xs font-medium text-[#575bd5]">
                        Current device
                      </p>
                    )}

                    {expired && (
                      <p className="text-xs text-amber-700">
                        Expired
                      </p>
                    )}

                    <p className="mt-2 text-xs text-slate-500">
                      Last used: {date(device.last_used_at)}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Expires: {date(device.expires_at)}
                    </p>
                  </div>
                </div>

                <button
                  className={`${button} text-red-600`}
                  disabled={busy}
                  onClick={() => void revoke(device)}
                >
                  {device.current_device ? "Sign out" : "Revoke access"}
                </button>
              </div>
            );
          })}
        </div>

        {devices.data && (
          <Pagination
            page={devices.data.current_page}
            last={devices.data.last_page}
            change={setDevicePage}
          />
        )}
      </section>

      <section className={card}>
        <h2 className="flex items-center gap-2 font-semibold">
          <History size={20} className="text-[#575bd5]" />
          Login &amp; security history
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Review recent authentication activity on your account.
        </p>

        {activity.error && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {activity.error}
          </p>
        )}

        {!activity.data && !activity.error && (
          <p className="py-6 text-sm text-slate-500">
            Loading activity...
          </p>
        )}

        {activity.data?.data.length === 0 && (
          <p className="py-6 text-sm text-slate-500">
            No activity records found.
          </p>
        )}

        {activity.data && activity.data.data.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-3 font-medium">Activity</th>
                  <th className="p-3 font-medium">Device</th>
                  <th className="p-3 font-medium">IP address</th>
                  <th className="p-3 font-medium">Date</th>
                  <th className="p-3 font-medium">Result</th>
                </tr>
              </thead>

              <tbody>
                {activity.data.data.map((record) => (
                  <tr key={record.id} className="border-b border-slate-100">
                    <td className="p-3 capitalize">
                      {record.event.replaceAll("_", " ")}
                    </td>

                    <td className="p-3">
                      {record.device_name ?? "—"}
                    </td>

                    <td className="p-3">
                      {record.ip_address ?? "—"}
                    </td>

                    <td className="p-3">
                      {date(record.created_at)}
                    </td>

                    <td className="p-3">
                      <span className={
                        record.successful
                          ? "text-emerald-700"
                          : "text-red-700"
                      }>
                        {record.successful ? "Success" : "Failed"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activity.data && (
          <Pagination
            page={activity.data.current_page}
            last={activity.data.last_page}
            change={setActivityPage}
          />
        )}
      </section>

      <section className="rounded-xl border border-red-200 bg-white p-5">

        <h2 className="flex items-center gap-2 font-semibold text-red-700">
          <LogOut size={20} />
          Sign out all devices
        </h2>

        <p className="my-3 text-sm text-slate-500">
          Revoke every access token associated with your account,
          including your current session.
        </p>

        <button
          disabled={busy}
          onClick={() => void logoutAll()}
          className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
        >
          {busy ? "Processing..." : "Sign out all devices"}
        </button>

      </section>

    </div>
  );
}
