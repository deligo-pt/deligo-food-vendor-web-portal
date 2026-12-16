import VendorAgreement from "@/src/components/Agreement/VendorAgreement";
import { getCurrentAgreementVersion } from "@/src/services/becomeVendor/become-vendor";
import { getProfileData } from "@/src/services/dashboard/profile/profile.service";
import { IAgreement } from "@/src/types/agreement.type";
import { TVendor } from "@/src/types/vendor.type";

/**
 * The agreement screen (guide §3.5): approved accounts sign here, first time
 * and after a rank change alike. The server creates the agreement on approval,
 * so there is nothing to create first.
 *
 * Postman: Deligo Server (Panel-Wise) > 02. Vendor & Sub-Vendor Panel >
 * 01. Onboarding & Account Setup > 8. Get My Current Agreement
 */
export default async function VendorAgreementPage() {
  const [current, vendor] = await Promise.all([
    getCurrentAgreementVersion(),
    getProfileData(),
  ]);

  return (
    <VendorAgreement
      agreement={(current?.success ? current.data : null) as IAgreement | null}
      vendor={vendor as TVendor}
    />
  );
}
