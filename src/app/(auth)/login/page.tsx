"use client";

import { Suspense, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authService } from "@/services/auth.service";
import { apiErrorMessage } from "@/lib/api";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setMessage("");
    setLoading(true);
    const submittedPassword = password;
    setPassword("");
    try {
      const user = await authService.login({ email, password: submittedPassword });
      window.location.replace(user.must_change_password ? "/change-password" : "/dashboard");
    } catch (error) {
      setMessage(apiErrorMessage(error, "Cannot connect to the authentication service."));
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f5f5f5] px-4">

      <section className="flex min-h-dvh w-full max-w-[480px] items-center justify-center bg-white px-7 sm:px-12">

        <div className="w-full max-w-[380px]">

          <div className="mb-9 text-center">
            <h1 className="text-2xl font-medium text-gray-800">
              Login
            </h1>

            <p className="mt-2 text-xs tracking-wide text-gray-400">
              ASHBHUB IRP
            </p>
          </div>

          <Suspense><LogoutNotice /></Suspense>

          <form method="post" onSubmit={handleLogin} className="space-y-4">

            <input
              type="email"
              aria-label="Email"
              placeholder="Email"
              autoComplete="email"
              required
              maxLength={255}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-[56px] w-full rounded-lg border border-gray-200 bg-white px-4 text-sm text-gray-800 outline-none transition focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100"
            />

            <input
              type={showPassword ? "text" : "password"}
              aria-label="Password"
              placeholder="Password"
              autoComplete="current-password"
              required
              maxLength={72}
              disabled={loading}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-[56px] w-full rounded-lg border border-gray-200 bg-white px-4 text-sm text-gray-800 outline-none transition focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">

              <label className="flex cursor-pointer items-center gap-2 text-gray-500">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(event) =>
                    setShowPassword(event.target.checked)
                  }
                  className="accent-[#575bd5]"
                />
                Show Password
              </label>

              <Link
                href="/forgot-password"
                className="text-[#575bd5] hover:underline"
              >
                Forgot Password?
              </Link>

            </div>

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="h-12 w-full cursor-pointer rounded-lg bg-[#575bd5] text-sm font-medium tracking-wide text-white transition hover:bg-[#484cc1] active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
            >
              {loading ? "Signing in…" : "LOGIN"}
            </button>

            {message && (
              <p role="status" className="text-center text-xs text-amber-600">
                {message}
              </p>
            )}

          </form>

          <p className="mt-5 text-center text-xs text-gray-500">
            Need an account? Contact your administrator.
          </p>

        </div>

      </section>

    </main>
  );
}

function LogoutNotice() {
  if (useSearchParams().get("logout") !== "unconfirmed") return null;
  return (
    <p role="alert" className="mb-4 text-center text-xs text-amber-700">
      You signed out of this browser. Laravel did not confirm token revocation.
    </p>
  );
}
