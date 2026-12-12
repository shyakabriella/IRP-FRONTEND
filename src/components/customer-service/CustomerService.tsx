"use client";

import CustomerRequests from "./CustomerRequests";

import {
  useState,
  useEffect,
  type FormEvent,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  UtensilsCrossed,
  Users,
  Clock,
  CheckCircle2,
  QrCode,
  Plus,
  Minus,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Wallet,
  ShieldCheck,
} from "lucide-react";

type Session = {
  public_id: string;
  status: string;
  guest_count: number;
  requested_at?: string | null;
  request_expires_at?: string | null;
};

type SessionResponse = {
  session?: Session;
  participant_public_id?: string;
  expires_at?: string;
};

type Restaurant = {
  hotel?: { name: string };
  outlet?: { name: string };
  table?: {
    name: string;
    code: string;
  };
  service_available: boolean;
};

const input =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-base outline-none focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100";

const primary =
  "flex w-full items-center justify-center gap-2 rounded-2xl bg-[#575bd5] px-5 py-4 font-semibold text-white hover:bg-[#484cba] disabled:cursor-not-allowed disabled:opacity-50";

const secondary =
  "flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 font-medium text-slate-700 disabled:opacity-50";

async function request<T>(
  action: string,
  data?: object,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(
    `/api/customer-service/${action}`,
    {
      method: data === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      signal,
      headers: {
        Accept: "application/json",
        ...(data !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body: data === undefined
        ? undefined
        : JSON.stringify(data),
    },
  );

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message ??
      "Unable to complete your request.",
    );
  }

  return result as T;
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Restaurant service is temporarily unavailable.";
}

function Feedback({ error }: { error?: string }) {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-2xl bg-red-50 p-4 text-sm text-red-700"
    >
      <AlertCircle size={19} className="shrink-0" />
      {error}
    </div>
  );
}

function Loading() {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
      <LoaderCircle
        size={22}
        className="animate-spin text-[#575bd5]"
      />
      Loading...
    </div>
  );
}

function SessionPanel({
  initial,
}: {
  initial?: SessionResponse;
}) {
  const [data, setData] = useState<SessionResponse | null>(
    initial ?? null,
  );

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    let running = false;

    async function check() {
      if (running) return;

      running = true;

      try {
        const result = await request<{
          data: SessionResponse;
        }>("current", undefined, controller.signal);

        if (!controller.signal.aborted) {
          setData(result.data);
          setError("");
        }

      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(errorMessage(cause));
        }

      } finally {
        running = false;
      }
    }

    void check();

    const timer = window.setInterval(
      () => {
        if (document.visibilityState === "visible") {
          void check();
        }
      },
      10000,
    );

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [revision]);

  async function renew() {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await request("renew", {});

      setRevision((value) => value + 1);

    } catch (cause) {
      setError(errorMessage(cause));

    } finally {
      setBusy(false);
    }
  }

  const session = data?.session;

  if (!session) {
    return (
      <div className="space-y-4">
        <Feedback error={error} />

        {!error && <Loading />}

        {error && (
          <>
            <button
              type="button"
              className={secondary}
              onClick={() => setRevision((value) => value + 1)}
            >
              <RefreshCw size={18} />
              Check again
            </button>

            <p className="text-center text-sm text-slate-500">
              Scan your table QR code or use a valid customer invitation.
            </p>

            <Link href="/service/join" className={primary}>
              Join a dining session
            </Link>
          </>
        )}
      </div>
    );
  }

  const active = session.status === "active";
  const pending = session.status === "pending";
  const payment = session.status === "payment_pending";

  return (
    <div className="space-y-5">
      <Feedback error={error} />

      <div className="rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-sm">
        <div className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${
          active
            ? "bg-emerald-50 text-emerald-600"
            : pending
              ? "bg-amber-50 text-amber-600"
              : "bg-indigo-50 text-[#575bd5]"
        }`}>
          {active
            ? <CheckCircle2 size={40} />
            : pending
              ? <Clock size={40} />
              : payment
                ? <Wallet size={40} />
                : <ShieldCheck size={40} />}
        </div>

        <h2 className="mt-5 text-2xl font-bold">
          {pending
            ? "Waiting for approval"
            : active
              ? "Welcome to your table!"
              : payment
                ? "Payment requested"
                : session.status.replaceAll("_", " ")}
        </h2>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          {pending
            ? "Your request has been sent to restaurant staff. Please wait for confirmation."
            : active
              ? "Your dining session is active."
              : payment
                ? "Restaurant staff can assist you with payment."
                : "Your current dining session status is shown above."}
        </p>

        <div className="mt-5 flex justify-center gap-2 text-sm font-medium text-[#575bd5]">
          <Users size={18} />
          {session.guest_count} guests
        </div>
      </div>

      {pending && (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-700">
          <LoaderCircle size={18} className="animate-spin" />
          Checking for staff approval...
        </div>
      )}

      {(pending || active || payment) && !error && (
        <CustomerRequests
          key={`${session.public_id}:${data?.participant_public_id ?? ""}`}
          sessionStatus={session.status}
        />
      )}

      <button
        type="button"
        className={secondary}
        onClick={() => setRevision((value) => value + 1)}
      >
        <RefreshCw size={18} />
        Refresh session status
      </button>

      {(active || payment) && !error && (
        <button
          type="button"
          className={secondary}
          disabled={busy}
          onClick={() => void renew()}
        >
          <ShieldCheck size={18} />
          {busy ? "Renewing..." : "Renew secure access"}
        </button>
      )}

      <p className="text-center text-xs text-slate-400">
        Session reference: {session.public_id.slice(-8)}
      </p>
    </div>
  );
}

function JoinForm() {
  const router = useRouter();

  const [invitation, setInvitation] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await request("join", {
        invitation_token: invitation.trim(),
        display_name: name.trim() || null,
      });

      router.replace("/service/session");

    } catch (cause) {
      setError(errorMessage(cause));

    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={join} className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">
          Join your table
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Ask restaurant staff for your private invitation.
        </p>
      </div>

      <Feedback error={error} />

      <label className="grid gap-2 text-sm font-medium">
        Invitation code

        <input
          className={input}
          value={invitation}
          onChange={(event) => setInvitation(event.target.value)}
          maxLength={68}
          autoComplete="off"
          spellCheck={false}
          required
          placeholder="Enter your invitation"
        />
      </label>

      <label className="grid gap-2 text-sm font-medium">
        Your name (optional)

        <input
          className={input}
          value={name}
          maxLength={100}
          onChange={(event) => setName(event.target.value)}
          placeholder="Enter your name"
        />
      </label>

      <button
        type="submit"
        className={primary}
        disabled={busy || !invitation.trim()}
      >
        {busy
          ? <LoaderCircle className="animate-spin" size={20} />
          : <Users size={20} />}

        Join dining session
      </button>
    </form>
  );
}

function TableWelcome({ token }: { token: string }) {
  const router = useRouter();

  const [restaurant, setRestaurant] =
    useState<Restaurant | null>(null);

  const [name, setName] = useState("");
  const [guests, setGuests] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    request<{
      data?: Restaurant;
      service_available?: boolean;
    }>("resolve", { token }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;

        const resolved = result.data ?? result;

        if (typeof resolved.service_available !== "boolean") {
          throw new Error("Invalid restaurant response.");
        }

        setRestaurant(resolved as Restaurant);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(errorMessage(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [token]);

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy || !restaurant?.service_available) return;

    setBusy(true);
    setError("");

    try {
      await request("start", {
        qr_token: token,
        guest_count: guests,
        display_name: name.trim() || null,
      });

      router.replace("/service/session");

    } catch (cause) {
      setError(errorMessage(cause));

    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading />;

  if (!restaurant) {
    return (
      <div className="space-y-4 text-center">
        <QrCode
          size={46}
          className="mx-auto text-slate-300"
        />

        <h1 className="text-xl font-bold">
          Unable to open table
        </h1>

        <Feedback error={error} />

        <p className="text-sm text-slate-500">
          Please scan a valid restaurant table QR code or contact staff.
        </p>

        <Link href="/service/join" className={secondary}>
          Join an existing session
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-[#575bd5] p-6 text-center text-white">
        <UtensilsCrossed
          size={38}
          className="mx-auto"
        />

        <h1 className="mt-4 text-2xl font-bold">
          {restaurant.hotel?.name ?? "Welcome"}
        </h1>

        <p className="mt-1 text-sm text-indigo-100">
          {restaurant.outlet?.name ?? "Restaurant"}
        </p>

        <span className="mt-4 inline-block rounded-full bg-white/20 px-4 py-2 text-sm font-semibold">
          {restaurant.table?.name ??
            restaurant.table?.code ??
            "Your table"}
        </span>
      </div>

      <Feedback error={error} />

      {!restaurant.service_available ? (
        <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
          Restaurant service is currently unavailable. Please contact staff.
        </div>
      ) : (
        <form onSubmit={start} className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold">
              Welcome!
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Start your dining experience.
            </p>
          </div>

          <label className="grid gap-2 text-sm font-medium">
            Your name (optional)

            <input
              className={input}
              value={name}
              maxLength={100}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your name"
            />
          </label>

          <div>
            <p className="text-sm font-medium">
              Number of guests
            </p>

            <div className="mt-3 flex items-center justify-between rounded-2xl border border-slate-200 p-3">
              <button
                type="button"
                aria-label="Decrease guest count"
                className="rounded-xl bg-indigo-50 p-3 text-[#575bd5] disabled:opacity-40"
                disabled={guests <= 1 || busy}
                onClick={() => setGuests((value) => value - 1)}
              >
                <Minus size={22} />
              </button>

              <span className="text-3xl font-bold">
                {guests}
              </span>

              <button
                type="button"
                aria-label="Increase guest count"
                className="rounded-xl bg-indigo-50 p-3 text-[#575bd5] disabled:opacity-40"
                disabled={guests >= 100 || busy}
                onClick={() => setGuests((value) => value + 1)}
              >
                <Plus size={22} />
              </button>
            </div>
          </div>

          <button
            type="submit"
            className={primary}
            disabled={busy}
          >
            {busy
              ? <LoaderCircle className="animate-spin" size={20} />
              : <Users size={20} />}

            Start dining session
          </button>
        </form>
      )}

      <div className="border-t border-slate-200 pt-5">
        <Link href="/service/join" className={secondary}>
          Join an existing session
        </Link>

        <Link
          href="/service/session"
          className="mt-4 block text-center text-sm font-medium text-[#575bd5]"
        >
          Return to my current session
        </Link>
      </div>
    </div>
  );
}

export default function CustomerService({
  mode,
  token,
}: {
  mode: "table" | "join" | "session";
  token?: string;
}) {
  return (
    <main className="min-h-dvh bg-[#f6f7fb] px-4 py-6 text-slate-900 sm:py-10">
      <div className="mx-auto max-w-md space-y-6">
        <header className="flex items-center justify-center gap-2">
          <span className="rounded-xl bg-indigo-100 p-2 text-[#575bd5]">
            <UtensilsCrossed size={22} />
          </span>

          <span className="text-sm font-bold tracking-wide">
            CUSTOMER SERVICE
          </span>
        </header>

        {mode === "table" && token && (
          <TableWelcome token={token} />
        )}

        {mode === "join" && <JoinForm />}

        {mode === "session" && <SessionPanel />}

        <footer className="space-y-2 py-5 text-center">
          <p className="text-xs text-slate-400">
            Powered by ASHBHUB IRP
          </p>

          <p className="flex items-center justify-center gap-1 text-xs text-slate-400">
            <ShieldCheck size={13} />
            Secure customer access
          </p>
        </footer>
      </div>
    </main>
  );
}
