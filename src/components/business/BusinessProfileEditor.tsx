"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  ImagePlus,
  Check,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Save,
  Upload,
  Settings2,
} from "lucide-react";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  businessRequest,
  BusinessApiError,
} from "@/modules/business/services/business-api";
import type { BusinessProfile } from "@/types/business";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-transparent px-3 py-3 text-sm outline-none focus:border-[#575bd5]";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#575bd5] px-5 py-3 text-sm font-semibold text-white hover:bg-[#484dc2] disabled:opacity-50";

const secondary =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium disabled:opacity-50";

const steps = [
  "Business information",
  "Business branding",
  "Review and completion",
];

function explain(error: unknown) {
  if (error instanceof BusinessApiError && error.errors) {
    return Object.values(error.errors).flat().join(" ");
  }

  return error instanceof Error ? error.message : "Request failed.";
}

export default function BusinessProfileEditor({
  initial,
  onboarding,
}: {
  initial: BusinessProfile;
  onboarding: boolean;
}) {
  const router = useRouter();

  const [profile, setProfile] = useState(initial);
  const [step, setStep] = useState(
    onboarding ? Math.min(3, Math.max(1, initial.onboarding_step)) : 1,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [imageVersion, setImageVersion] = useState(0);

  const lock = useRef(false);

  const root = `business-workspace/${profile.public_id}`;

  const fields = [
    ["display_name", "Business name", "text", true],
    ["legal_name", "Legal name", "text", false],
    ["email", "Business email", "email", onboarding],
    ["phone", "Business phone", "tel", onboarding],
    ["address", "Business address", "text", onboarding],
    ["website", "Website", "url", false],
    ["registration_number", "Registration number", "text", false],
    ["tax_number", "Tax identification number", "text", false],
  ] as const;

  function change(
    key: keyof BusinessProfile,
    value: string,
  ) {
    setProfile((old) => ({
      ...old,
      [key]: value,
    }));
  }

  async function saveProfile(nextStep?: number) {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        display_name: profile.display_name.trim(),
        legal_name: profile.legal_name || null,
        email: profile.email || null,
        phone: profile.phone || null,
        address: profile.address || null,
        website: profile.website || null,
        registration_number: profile.registration_number || null,
        tax_number: profile.tax_number || null,
        description: profile.description || null,
        primary_color: profile.primary_color,
        secondary_color: profile.secondary_color || null,
      };

      const response = await businessRequest<{
        data: BusinessProfile;
      }>(`${root}/profile`, "PATCH", payload);

      setProfile(response.data);

      setNotice("Business profile saved successfully.");

      if (nextStep) setStep(nextStep);

      return response.data;
    } catch (error) {
      setError(explain(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function uploadImage(
    file: File,
    kind: "logo" | "cover",
  ) {
    if (lock.current) return;

    setError("");
    setNotice("");

    if (
      !["image/jpeg", "image/png", "image/webp"]
        .includes(file.type)
    ) {
      setError("Choose a JPEG, PNG or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("The image must be smaller than 5 MB.");
      return;
    }

    lock.current = true;
    setBusy(true);

    try {
      const form = new FormData();

      form.append("image", file);

      const response = await businessRequest<{
        data: BusinessProfile;
      }>(`${root}/branding/${kind}`, "POST", form);

      // Preserve unsaved profile edits.
      setProfile((old) => ({
        ...old,
        has_logo: response.data.has_logo,
        has_cover: response.data.has_cover,
        onboarding_step: response.data.onboarding_step,
      }));

      setImageVersion((old) => old + 1);
      setNotice(`${kind === "logo" ? "Logo" : "Cover"} uploaded successfully.`);
    } catch (error) {
      setError(explain(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function finish() {
    if (lock.current) return;

    if (!profile.has_logo) {
      setError("Please upload your business logo.");
      setStep(2);
      return;
    }

    const saved = await saveProfile();

    if (!saved) return;

    lock.current = true;
    setBusy(true);
    setError("");

    try {
      await businessRequest(`${root}/complete`, "POST");

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setError(explain(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function submitInformation(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    void saveProfile(onboarding ? 2 : undefined);
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#575bd5]">
            ASHBHUB IRP
          </p>
          <h1 className="mt-2 text-2xl font-bold md:text-3xl">
            {onboarding
              ? "Set Up Your Business"
              : "Business Profile"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {onboarding
              ? "Complete your information and branding to activate your workspace."
              : "Manage your business information and visual identity."}
          </p>
        </div>

        {!onboarding && (
          <Link href="/dashboard" className={secondary}>
            <ArrowLeft size={17} /> Dashboard
          </Link>
        )}
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-7">
        <div className="mb-7 flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
            {profile.has_logo ? (
              <Image
                src={`/api/business/${root}/branding/logo?v=${imageVersion}`}
                alt="Business logo"
                width={64}
                height={64}
                unoptimized
                className="h-full w-full object-contain"
              />
            ) : (
              <Building2
                className="text-[#575bd5]"
                size={30}
              />
            )}
          </div>

          <div className="min-w-0">
            <h2 className="break-words text-xl font-semibold">
              {profile.display_name}
            </h2>
            <p className="mt-1 break-all text-xs text-slate-600">
              {profile.business_reference}
            </p>
            <p className="mt-1 text-xs capitalize text-slate-600">
              {profile.business_type.replaceAll("_", " ")}
            </p>
          </div>
        </div>

        <div className="mb-8 grid grid-cols-3 gap-2">
          {steps.map((label, index) => (
            <button
              type="button"
              key={label}
              disabled={busy}
              onClick={() => setStep(index + 1)}
              className={`rounded-xl border p-3 text-left ${
                step === index + 1
                  ? "border-[#575bd5] bg-[#575bd5]/5"
                  : "border-slate-200"
              }`}
            >
              <span className={`mb-2 flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                step >= index + 1
                  ? "bg-[#575bd5] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}>
                {step > index + 1 ? <Check size={14} /> : index + 1}
              </span>

              <span className="text-xs font-medium md:text-sm">
                {label}
              </span>
            </button>
          ))}
        </div>

        {error && (
          <div role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div role="status" className="mb-5 flex items-center gap-2 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 size={18} />
            {notice}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={submitInformation} className="space-y-5">
            <h3 className="text-lg font-semibold">
              Business Information
            </h3>

            <div className="grid gap-4 md:grid-cols-2">
              {fields.map(([key, label, type, required]) => (
                <label className="space-y-1.5 text-sm font-medium" key={key}>
                  <span>{label}{required ? " *" : ""}</span>

                  <input
                    className={inputClass}
                    type={type}
                    required={required}
                    disabled={busy}
                    value={profile[key] ?? ""}
                    onChange={(event) => change(key, event.target.value)}
                  />
                </label>
              ))}
            </div>

            <label className="block space-y-1.5 text-sm font-medium">
              <span>Business description</span>

              <textarea
                className={inputClass}
                rows={4}
                maxLength={5000}
                value={profile.description ?? ""}
                disabled={busy}
                onChange={(event) =>
                  change("description", event.target.value)
                }
              />
            </label>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="submit"
                className={primary}
                disabled={busy}
              >
                <Save size={17} />
                {busy
                  ? "Saving..."
                  : onboarding
                    ? "Save and Continue"
                    : "Save Profile"}
              </button>

              {!onboarding && (
                <button
                  type="button"
                  className={secondary}
                  onClick={() => setStep(2)}
                  disabled={busy}
                >
                  Branding <ArrowRight size={17} />
                </button>
              )}
            </div>
          </form>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">
              Business Branding
            </h3>

            <div className="grid gap-4 md:grid-cols-2">
              {(["logo", "cover"] as const).map((kind) => (
                <section key={kind} className="space-y-4 rounded-xl border border-slate-200 p-4">
                  <div>
                    <h4 className="font-semibold capitalize">
                      Business {kind} {kind === "logo" ? "*" : ""}
                    </h4>
                    <p className="mt-1 text-xs text-slate-600">
                      JPEG, PNG or WebP. Maximum 5 MB.
                    </p>
                  </div>

                  <div className="relative flex h-44 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50">
                    {profile[`has_${kind}`] ? (
                      <Image
                        src={`/api/business/${root}/branding/${kind}?v=${imageVersion}`}
                        alt={`Business ${kind}`}
                        fill
                        unoptimized
                        className={kind === "logo" ? "object-contain p-4" : "object-cover"}
                      />
                    ) : (
                      <div className="text-center text-slate-400">
                        <ImagePlus size={30} className="mx-auto mb-2" />
                        <p className="text-xs">No image uploaded</p>
                      </div>
                    )}
                  </div>

                  <label className={`${secondary} w-full cursor-pointer`}>
                    <Upload size={17} />
                    {profile[`has_${kind}`] ? "Replace image" : "Upload image"}

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={busy}
                      onChange={(event) => {
                        const file = event.target.files?.[0];

                        if (file) void uploadImage(file, kind);

                        event.target.value = "";
                      }}
                    />
                  </label>
                </section>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {(["primary_color", "secondary_color"] as const).map((key) => (
                <label className="space-y-2 text-sm font-medium" key={key}>
                  <span>{key === "primary_color" ? "Primary color" : "Secondary color"}</span>

                  <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
                    <input
                      type="color"
                      value={profile[key] ?? "#64748b"}
                      onChange={(event) => change(key, event.target.value)}
                      className="h-10 w-12 cursor-pointer"
                      disabled={busy}
                    />
                    <span className="font-mono text-sm">
                      {profile[key] ?? "Not selected"}
                    </span>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex justify-between gap-2">
              <button
                className={secondary}
                disabled={busy}
                onClick={() => setStep(1)}
              >
                <ArrowLeft size={17} /> Back
              </button>

              <button
                className={primary}
                disabled={busy}
                onClick={() => {
                  if (onboarding && !profile.has_logo) {
                    setError("Upload your business logo before continuing.");
                    return;
                  }

                  void saveProfile(3);
                }}
              >
                Save and Continue <ArrowRight size={17} />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">
              {onboarding ? "Review and Activate" : "Profile Summary"}
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Business", profile.display_name],
                ["Type", profile.business_type],
                ["Email", profile.email],
                ["Telephone", profile.phone],
                ["Address", profile.address],
                ["Country", profile.country],
                ["Currency", profile.currency],
                ["Timezone", profile.timezone],
                ["Logo", profile.has_logo ? "Uploaded" : "Not uploaded"],
                ["Cover", profile.has_cover ? "Uploaded" : "Optional"],
              ].map(([label, value]) => (
                <div className="rounded-lg border border-slate-200 p-4" key={label}>
                  <p className="text-xs text-slate-600">{label}</p>
                  <p className="mt-1 break-words text-sm font-semibold capitalize">{value || "Not provided"}</p>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
              <Settings2 className="shrink-0 text-[#575bd5]" size={21} />
              <p className="text-sm text-slate-600">
                Location settings and available operational modules remain managed through your authorized workspace.
              </p>
            </div>

            <div className="flex flex-wrap justify-between gap-3">
              <button
                className={secondary}
                disabled={busy}
                onClick={() => setStep(2)}
              >
                <ArrowLeft size={17} /> Back
              </button>

              <button
                className={primary}
                disabled={busy}
                onClick={() => {
                  if (onboarding) {
                    void finish();
                  } else {
                    void saveProfile().then((saved) => {
                      if (saved) router.refresh();
                    });
                  }
                }}
              >
                <CheckCircle2 size={18} />
                {busy
                  ? "Saving..."
                  : onboarding
                    ? "Complete Business Setup"
                    : "Save Changes"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
