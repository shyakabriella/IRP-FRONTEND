import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadBusinessProfile } from "@/lib/business-profile";
import BusinessProfileEditor from "@/components/business/BusinessProfileEditor";

async function OnboardingContent() {
  await connection();

  const { user, token } = await requireUser();

  if (!user.workspace?.requires_onboarding) {
    redirect("/dashboard");
  }

  const pending = user.workspace.pending_businesses[0];

  if (!pending) {
    return <p className="p-6">No pending business profile was found.</p>;
  }

  const profile = await loadBusinessProfile(
    pending.public_id,
    token,
  );

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl p-8">
        <h1 className="text-xl font-semibold">
          Business profile unavailable
        </h1>
        <p className="mt-3 text-sm text-slate-500">
          Refresh the page or contact ASHBHUB support.
        </p>
      </div>
    );
  }

  return <BusinessProfileEditor initial={profile} onboarding />;
}

export default function Page() {
  return (
    <main className="min-h-dvh bg-[#f5f7fb] px-4 py-8 text-slate-900 md:py-12">
      <Suspense fallback={<p className="p-8 text-center">Loading business setup...</p>}>
        <OnboardingContent />
      </Suspense>
    </main>
  );
}
