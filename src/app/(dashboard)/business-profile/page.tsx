import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadBusinessProfile } from "@/lib/business-profile";
import BusinessProfileEditor from "@/components/business/BusinessProfileEditor";

type Props = {
  searchParams: Promise<{ business?: string }>;
};

async function ProfileContent({ searchParams }: Props) {
  await connection();

  const { user, token } = await requireUser();

  if (user.workspace?.type !== "business") {
    redirect("/dashboard");
  }

  const query = await searchParams;

  const available = user.workspace.businesses.filter(
    (business) => business.id !== null,
  );

  const selected = query.business
    ? available.find((business) => business.id === query.business)
    : available.length === 1
      ? available[0]
      : undefined;

  if (!selected?.id) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Business Profile</h1>
        <p className="text-sm text-slate-500">
          Select a business to manage its profile.
        </p>

        {available.map((business) => (
          <Link
            className="block rounded-xl border border-slate-200 bg-white p-5 font-medium"
            key={business.id}
            href={`/business-profile?business=${business.id}`}
          >
            {business.name}
          </Link>
        ))}

        {!available.length && (
          <p>No editable business profiles are available.</p>
        )}
      </section>
    );
  }

  const profile = await loadBusinessProfile(selected.id, token);

  if (!profile) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="font-semibold">Business profile unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">
          Profile management requires an authorized owner account.
        </p>
      </section>
    );
  }

  return <BusinessProfileEditor key={profile.public_id} initial={profile} onboarding={false} />;
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading profile...</p>}>
      <ProfileContent {...props} />
    </Suspense>
  );
}
