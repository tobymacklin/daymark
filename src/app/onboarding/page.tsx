import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DaymarkMark, DaymarkWordmark } from "@/components/brand/mark";
import { AccountForm } from "@/components/onboarding/account-form";
import { getCurrentUser } from "@/lib/authentication/current-user";

export const metadata = { title: "Welcome" };
export const instant = false;

type OnboardingPageProps = {
  searchParams: Promise<{ confirmed?: string }>;
};

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  await connection();
  const user = await getCurrentUser();
  if (user?.emailAccount) redirect("/today");
  const params = await searchParams;

  return (
    <div className="flex min-h-full flex-col bg-paper px-5 py-8 text-forest-ink sm:px-8">
      <div className="mx-auto w-full max-w-lg">
        <Link href="/" className="inline-flex items-center gap-2">
          <DaymarkMark className="h-9 w-9" title="" />
          <DaymarkWordmark className="text-2xl" />
        </Link>
        <h1 className="mt-10 font-display text-4xl leading-tight">Sign in</h1>
        <p className="mt-3 text-base leading-7 text-forest-ink/70">
          Use the email and password for your Daymark account. New here? Choose Create account.
        </p>
        <div className="mt-8">
          <AccountForm confirmed={params.confirmed === "1"} />
        </div>
      </div>
    </div>
  );
}
