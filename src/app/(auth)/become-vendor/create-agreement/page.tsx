import { redirect } from "next/navigation";

/**
 * Old sign-up step. Vendors now sign after approval, on `/vendor/agreement`
 * (the server answers AGREEMENT_AVAILABLE_AFTER_APPROVAL before that).
 */
export default function OldAgreementStepPage() {
  redirect("/become-vendor/registration-status");
}
