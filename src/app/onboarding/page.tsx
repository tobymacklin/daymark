import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DaywynMark, DaywynWordmark } from "@/components/brand/mark";
import { AccountForm } from "@/components/onboarding/account-form";
import { getCurrentUser } from "@/lib/authentication/current-user";

export const metadata = { title: "Welcome" };
export const instant = false;

type OnboardingPageProps = {
  searchParams: Promise<{ confirmed?: string; mode?: string }>;
};

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  await connection();
  const user = await getCurrentUser();
  if (user?.emailAccount) redirect("/today");
  const params = await searchParams;
  const creating = params.mode === "create" && params.confirmed !== "1";

  return (
    <div className="flex min-h-full flex-col bg-paper px-5 py-8 text-forest-ink sm:px-8">
      <div className="mx-auto w-full max-w-lg">
        <Link href="/" className="inline-flex items-center gap-2">
          <DaywynMark className="h-9 w-9" title="" />
          <DaywynWordmark className="text-2xl" />
        </Link>
        <h1 className="mt-10 font-display text-4xl leading-tight">{creating ? "Create account" : "Sign in"}</h1>
        <p className="mt-3 text-base leading-7 text-forest-ink/70">
          {creating
            ? "Use your email and password to make a Daywyn account. Already have one? Choose Sign in."
            : "Use the email and password for your Daywyn account. New here? Choose Create account."}
        </p>
        <div className="mt-8">
          <AccountForm
            key={creating ? "create" : "sign-in"}
            confirmed={params.confirmed === "1"}
            initialMode={creating ? "create" : "sign-in"}
          />
        </div>
      </div>
    </div>
  );
}
