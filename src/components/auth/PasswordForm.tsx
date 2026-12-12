"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import axios from "axios";
import { apiErrorMessage } from "@/lib/api";
import { authService } from "@/services/auth.service";

type Action = "forgot-password" | "reset-password" | "change-password";

const titles = {
  "forgot-password": "Forgot password",
  "reset-password": "Reset password",
  "change-password": "Change password",
};

const inputClass = "h-12 w-full rounded-lg border border-gray-200 px-4 text-sm text-gray-800";

export default function PasswordForm({ action }: { action: Action }) {
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const [message, setMessage] = useState("");
  const changing = action === "change-password";
  const resetting = action === "reset-password";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || finished) return;

    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (resetting) {
      const query = new URLSearchParams(window.location.search);
      fields.email = query.get("email") ?? "";
      fields.token = query.get("token") ?? "";
      if (!fields.email || !fields.token) {
        form.reset();
        setMessage("Open the password reset link from your email.");
        return;
      }
    }
    form.reset();
    setBusy(true);
    setMessage("");
    try {
      setMessage(await authService.updatePassword(action, fields));
      setFinished(true);
    } catch (error) {
      if (changing && axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) {
        window.location.replace("/login");
        return;
      }
      setMessage(apiErrorMessage(error, "Cannot connect to the password service."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f5f5f5] px-4">
      <section className="flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-6 bg-white px-7 sm:px-12">
        <h1 className="text-center text-2xl font-medium text-gray-800">{titles[action]}</h1>
        {!finished && (
          <form method="post" onSubmit={submit} className="space-y-4">
            <fieldset disabled={busy} className="space-y-4">
              {action === "forgot-password" ? (
                <input name="email" type="email" aria-label="Email" placeholder="Email" autoComplete="email" required maxLength={255} className={inputClass} />
              ) : (
                <>
                  {changing && (
                    <input name="current_password" type="password" aria-label="Current password" placeholder="Current password" autoComplete="current-password" required maxLength={255} className={inputClass} />
                  )}
                  <p id="password-rules" className="text-sm text-gray-600">
                    Use 12–64 characters and at most 72 bytes, including uppercase and lowercase letters, a number, and a symbol.
                  </p>
                  <input name="password" type="password" aria-label="New password" aria-describedby="password-rules" placeholder="New password" autoComplete="new-password" required minLength={12} maxLength={64} className={inputClass} />
                  <input name="password_confirmation" type="password" aria-label="Confirm password" placeholder="Confirm password" autoComplete="new-password" required maxLength={64} className={inputClass} />
                </>
              )}
              <button type="submit" className="h-12 w-full rounded-lg bg-[#575bd5] text-sm font-medium text-white disabled:opacity-60">
                {busy ? "Submitting…" : action === "forgot-password" ? "Request reset link" : "Save password"}
              </button>
            </fieldset>
          </form>
        )}
        {message && <p role="status" className="text-center text-sm text-gray-700">{message}</p>}
        <Link href="/login" className="text-center text-sm text-[#575bd5] hover:underline">Back to login</Link>
      </section>
    </main>
  );
}
