import { redirect } from "next/navigation";

/** Kept for old links: signing lives on `/vendor/agreement` now. */
export default function ReSignAgreementPage() {
  redirect("/vendor/agreement");
}
