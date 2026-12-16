"use client";

import { TOnboardingStep } from "@/src/types/vendor-rank.type";
import { Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

/** Pages an account waiting to sign may still open. */
const OPEN_WHILE_UNSIGNED = ["/vendor/agreement", "/vendor/profile"];

/**
 * Sends an approved account that still has to sign (`onboardingStep:
 * PENDING_AGREEMENT_SIGNATURE`, guide §3.5) to the agreement screen. Until it
 * signs, orders and every change answer 403 anyway.
 *
 * Not for a pending rank change (`hasPendingRankAgreement`): that store keeps
 * working and only gets a banner.
 */
export default function AgreementGate({
  onboardingStep,
  children,
}: {
  onboardingStep?: TOnboardingStep;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const mustSign =
    onboardingStep === "PENDING_AGREEMENT_SIGNATURE" &&
    !OPEN_WHILE_UNSIGNED.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  useEffect(() => {
    if (mustSign) router.replace("/vendor/agreement");
  }, [mustSign, router]);

  if (mustSign) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#DC3173]" />
      </div>
    );
  }

  return <>{children}</>;
}
