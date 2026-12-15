"use client";

import ProfileDoc, { IVendorDocs } from "@/src/components/Profile/ProfileDoc";
import { ProfileInfoRow } from "@/src/components/Profile/ProfileInfoRow";
import ProfilePhoto from "@/src/components/Profile/ProfilePhoto";
import ProfilePhone, { isPhoneLocked } from "@/src/components/Profile/ProfilePhone";
import ProfileChangesOpen from "@/src/components/Profile/ProfileChangesOpen";
import { ProfileSection } from "@/src/components/Profile/ProfileSection";
import { USER_STATUS } from "@/src/consts/user.const";
import { useTranslation } from "@/src/hooks/use-translation";
import { TVendor } from "@/src/types/vendor.type";
import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  BriefcaseIcon,
  Building2Icon,
  BuildingIcon,
  CalendarDaysIcon,
  CalendarIcon,
  ClockIcon,
  CreditCardIcon,
  FileTextIcon,
  GlobeIcon,
  HashIcon,
  HelpCircleIcon,
  MailIcon,
  MapIcon,
  MapPinIcon,
  NetworkIcon,
  PencilLine,
  ShieldCheckIcon,
  ShoppingBagIcon,
  StarIcon,
  UserIcon,
} from "lucide-react";
import AgreementHistory from "./AgreementHistory";
import MyCommercialTerms from "./MyCommercialTerms";
import WeeklyScheduleSummary from "@/src/components/Schedule/WeeklyScheduleSummary";
import Link from "next/link";
import { IAgreement, IAgreementsResponse } from "@/src/types/agreement.type";
import { Button } from "../ui/button";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface IProps {
  vendor: TVendor;
  agreementsData: IAgreementsResponse;
  currentAgreement: IAgreement;
}

export default function Profile({ vendor, agreementsData, currentAgreement }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const getStatusColor = (status: keyof typeof USER_STATUS) => {
    const colors = {
      APPROVED: "bg-green-100 text-green-700 border-green-200",
      SUBMITTED: "bg-gray-100 text-gray-700 border-gray-200",
      PENDING: "bg-yellow-100 text-yellow-700 border-yellow-200",
      [status]: "bg-red-100 text-red-700 border-red-200",
    };
    return colors[status];
  };

  const accountAge = Math.floor(
    (new Date().getTime() - new Date(vendor.createdAt).getTime()) /
    (1000 * 60 * 60 * 24),
  );


  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100">
      {/* Header with gradient */}
      <div className="relative bg-linear-to-r from-[#DC3173] to-[#FF6B9D] h-48 overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <motion.div
          className="absolute inset-0"
          animate={{
            backgroundPosition: ["0% 0%", "100% 100%"],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            repeatType: "reverse",
          }}
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)",
            backgroundSize: "50px 50px",
          }}
        />
      </div>

      <div className="-mt-20 pb-12">
        {/* Profile Header Card */}
        <motion.div
          className="bg-white rounded-3xl shadow-xl p-8 mb-8 relative"
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.5,
          }}
        >
          <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6">
            <ProfilePhoto currentPhoto={vendor.profilePhoto} />

            <div className="flex-1 text-center lg:text-left">
              <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-gray-900">
                  {vendor.name?.firstName} {vendor.name?.lastName}
                </h1>
                <motion.span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(
                    vendor.status,
                  )}`}
                  animate={{
                    scale: [1, 1.05, 1],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                  }}
                >
                  {vendor.status}
                </motion.span>
              </div>

              <div className="flex flex-col lg:flex-row items-center gap-4 text-gray-600 mb-4">
                <div className="flex items-center gap-2">
                  <MailIcon className="w-4 h-4" />
                  <span>{vendor.email}</span>
                </div>
                {vendor.isEmailVerified && (
                  <div className="flex items-center gap-1 text-[#DC3173]">
                    <ShieldCheckIcon className="w-4 h-4" />
                    <span className="text-sm font-medium">{t("verified")}</span>
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="flex flex-wrap justify-center lg:justify-start gap-6">
                {vendor.rating && (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-yellow-500">
                      <StarIcon className="w-5 h-5 fill-current" />
                      <span className="text-lg font-bold text-gray-900">
                        {vendor.rating.average}
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">
                      ({vendor.rating.totalReviews} {t("reviews")})
                    </span>
                  </div>
                )}
                {vendor.totalOrders ? (
                  <div className="flex items-center gap-2">
                    <ShoppingBagIcon className="w-5 h-5 text-[#DC3173]" />
                    <span className="text-lg font-bold text-gray-900">
                      {vendor.totalOrders}
                    </span>
                    <span className="text-sm text-gray-500">{t("orders")}</span>
                  </div>
                ) : (
                  ""
                )}
                <div className="flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-[#DC3173]" />
                  <span className="text-lg font-bold text-gray-900">
                    {accountAge}
                  </span>
                  <span className="text-sm text-gray-500">
                    {t("days_active")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* re sign agreement button */}
        {(currentAgreement?.status && currentAgreement.status !== "SIGNED") && <div className="mb-4 flex flex-row justify-end items-center">
          <Button type="button" disabled={isRedirecting} className="bg-[#DC3173] text-white" variant="outline" onClick={() => {
            setTimeout(() => {
              setIsRedirecting(true);
              router.push('/vendor/agreement');
              setIsRedirecting(false);
            }, 1000)
          }}>
            {isRedirecting ? t("redirecting") : t("re_sign_agreement")}
          </Button>
        </div>}

        <ProfileChangesOpen userId={vendor.userId} correctionRequest={vendor.correctionRequest} />

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Information */}
          <ProfileSection
            title={t("personal_information")}
            icon={UserIcon}
            delay={0.1}
          >
            <div className="space-y-1">
              <ProfilePhone userId={vendor.userId} number={vendor.contactNumber} locked={isPhoneLocked(vendor)} />
              <ProfileInfoRow
                label={t("email")}
                value={vendor.email}
                icon={MailIcon}
              />
            </div>
          </ProfileSection>

          {/* Business Details */}
          <ProfileSection
            title={t("businessDetails")}
            icon={BuildingIcon}
            delay={0.15}
          >
            <div className="space-y-1">
              <ProfileInfoRow
                label={t("business_name")}
                value={vendor.businessDetails?.businessName}
                icon={BriefcaseIcon}
              />
              <ProfileInfoRow
                label={t("company_legal_name")}
                value={vendor.businessDetails?.companyLegalName}
                icon={HelpCircleIcon}
              />
              <ProfileInfoRow
                label={t("business_type")}
                value={vendor.businessDetails?.businessType}
                icon={Building2Icon}
              />
              {vendor?.businessDetails?.businessType === "RESTAURANT" && (() => {
                const cuisineData = vendor?.businessDetails?.restaurantCuisineType;

                if (!cuisineData) return null;

                const cuisinesArray = Array.isArray(cuisineData) ? cuisineData : [cuisineData];

                return (
                  <ProfileInfoRow
                    label={t("restaurantCuisineType")}
                    value={cuisinesArray.join(", ")}
                    icon={Building2Icon}
                  />
                );
              })()}
              {/* <ProfileInfoRow
                label={t("license_mumber")}
                value={vendor.businessDetails?.businessLicenseNumber}
                icon={HashIcon}
              /> */}
              <ProfileInfoRow
                label={t("nif")}
                value={vendor.businessDetails?.NIF}
                icon={BuildingIcon}
              />
              <ProfileInfoRow
                label={t("number_of_branches")}
                value={vendor.businessDetails?.totalBranches}
                icon={NetworkIcon}
              />
              {/* Hours from the weekly schedule (or built from the legacy
                  fields for a store that has none yet), with a link to the
                  editor. The three legacy rows are a lossy summary once a
                  schedule exists (FRONTEND_VENDOR_SCHEDULE_GUIDE §7). */}
              <div className="flex items-start gap-3 py-2">
                <div className="w-5 h-5 text-[#DC3173] mt-0.5">
                  <CalendarDaysIcon className="w-full h-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-gray-500">{t("opening_hours")}</p>
                    <Link
                      href="/vendor/opening-hours"
                      className="inline-flex items-center gap-1 text-sm font-medium text-[#DC3173] hover:underline"
                    >
                      <PencilLine className="h-3.5 w-3.5" />
                      {t("schedule_edit_hours")}
                    </Link>
                  </div>
                  <WeeklyScheduleSummary details={vendor.businessDetails} className="mt-1" />
                </div>
              </div>
            </div>
          </ProfileSection>

          {/* Business Location */}
          <ProfileSection
            title={t("business_location")}
            icon={MapPinIcon}
            delay={0.2}
          >
            <div className="space-y-1">
              <ProfileInfoRow
                label={t("streetAddress")}
                value={`${vendor.businessLocation?.street}`}
                icon={MapIcon}
              />
              <ProfileInfoRow
                label={t("city")}
                value={vendor.businessLocation?.city}
                icon={Building2Icon}
              />
              <ProfileInfoRow
                label={t("postalCode")}
                value={vendor.businessLocation?.postalCode}
                icon={HashIcon}
              />
              <ProfileInfoRow
                label={t("country")}
                value={vendor.businessLocation?.country}
                icon={GlobeIcon}
              />
            </div>
          </ProfileSection>

          {/* Bank Details */}
          <ProfileSection
            title={t("bankDetails")}
            icon={CreditCardIcon}
            delay={0.25}
          >
            <div className="space-y-1">
              {/* <ProfileInfoRow
                label={t("bankName")}
                value={vendor.bankDetails?.bankName}
                icon={Building2Icon}
              /> */}
              <ProfileInfoRow
                label={t("accountHolder")}
                value={vendor.bankDetails?.accountHolderName}
                icon={UserIcon}
              />
              <ProfileInfoRow
                label={t("iban")}
                value={vendor.bankDetails?.iban.replace(/(.{4})/g, "$1 ")}
                icon={FileTextIcon}
              />
              {/* <ProfileInfoRow
                label={t("swift_code")}
                value={vendor.bankDetails?.swiftCode}
                icon={HashIcon}
              /> */}
            </div>
          </ProfileSection>

          {/* Documents */}
          <ProfileSection
            title={t("documents")}
            icon={FileTextIcon}
            delay={0.3}
          >
            <ProfileDoc documents={vendor?.documents as IVendorDocs} userId={vendor?.userId} />
          </ProfileSection>

          {/* Activity */}
          <ProfileSection
            title={t("account_activity")}
            icon={ClockIcon}
            delay={0.35}
          >
            <div className="space-y-1">
              {vendor.lastLoginAt && (
                <ProfileInfoRow
                  label={t("last_login")}
                  value={format(
                    vendor.lastLoginAt,
                    "hh:mm aa, do MMM yyyy",
                  ).toLocaleString()}
                  icon={ClockIcon}
                />
              )}
              <ProfileInfoRow
                label={t("account_created")}
                value={format(vendor.createdAt, "do MMM yyyy")}
                icon={CalendarIcon}
              />
              <ProfileInfoRow
                label={t("two_factor_auth")}
                value={vendor.twoFactorEnabled ? "Enabled" : "Disabled"}
                icon={ShieldCheckIcon}
              />
            </div>
          </ProfileSection>

          {/* Signed terms (rank, commission, minimum discount) */}
          <div className="lg:col-span-2">
            <MyCommercialTerms vendor={vendor} />
          </div>

          {/* Agreements Section */}
          {vendor?.role === "VENDOR" && <div className="lg:col-span-2">
            <AgreementHistory agreementsData={agreementsData} />
          </div>}
        </div>
      </div>
    </div>
  );
}
