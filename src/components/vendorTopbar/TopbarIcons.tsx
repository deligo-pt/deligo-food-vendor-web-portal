'use client';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SOSModal from "@/src/components/Dashboard/SOS/SOSModal";
import TopbarNotification from "@/src/components/vendorTopbar/TopbarNotification";
import { DESKTOP_QUERY, useMediaQuery } from "@/src/hooks/use-media-query";
import { useTranslation } from "@/src/hooks/use-translation";
import { logoutReq } from "@/src/services/auth/auth";
import { getCurrentAgreementVersion } from "@/src/services/becomeVendor/become-vendor";
import { AGREEMENT_SIGNED_EVENT } from "@/src/consts/agreement.const";
import { useStore } from "@/src/store/store";
import { IAgreement } from "@/src/types/agreement.type";
import { TVendor } from "@/src/types/vendor.type";
import { removeCookie } from "@/src/utils/cookies";
import { setLanguageCookie } from "@/src/utils/language";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ChevronDown,
  LogOut,
  User,
  UserIcon,
} from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const PRIMARY = "#DC3173";

type IProps = {
  vendor?: TVendor;
  /**
   * Which bar this copy sits in. There are two: the Sidebar's mobile bar
   * (`md:hidden`) and the Topbar, which is on screen from `md` up. CSS only
   * hides the other one, so both stay mounted. Only the copy on screen loads
   * the agreement and notifications; otherwise every load asks twice.
   */
  place: "mobile" | "desktop";
};

export default function TopbarIcons({ vendor, place }: IProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const onScreen = place === "desktop" ? isDesktop : !isDesktop;
  // The phone bar has ~360px for the logo, these icons and the ☰.
  const compact = place === "mobile";
  const { lang, setLang } = useStore();
  const { t } = useTranslation();
  const [profileOpen, setProfileOpen] = useState(false);
  const [openSosModal, setOpenSosModal] = useState(false);
  const [agreeVersion, setAgreeVersion] = useState<IAgreement | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  useEffect(() => {
    const urlLang = searchParams.get("lang");
    if (urlLang === "en" || urlLang === "pt") {
      setLang(urlLang);
    }
  }, [searchParams, setLang]);

  const handleLangChange = (value: "en" | "pt") => {
    setLang(value);

    // Save cookie
    setLanguageCookie(value);

    const params = new URLSearchParams(searchParams.toString());
    params.set("lang", value);

    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const logOut = async () => {
    const toastId = toast.loading("Logging out...");

    const result = await logoutReq();

    if (result?.success) {
      toast.success(result?.message || "Logout successful!", {
        id: toastId,
      });

      removeCookie("accessToken");
      removeCookie("refreshToken");
      router.push("/login");
      return;
    }
    if (result?.message === "NEXT_REDIRECT") {
      toast.success("Logout successful!", {
        id: toastId,
      });

      removeCookie("accessToken");
      removeCookie("refreshToken");
      router.push("/login");
      return;
    }

    if (result?.success === false) {
      toast.success("Logout successful!", {
        id: toastId,
      });

      removeCookie("accessToken");
      removeCookie("refreshToken");
      router.push("/login");
      return;
    }

    toast.error(result?.message || "Logout failed", { id: toastId });

  };

  // The notice is client state, so no `router.refresh()` here. There used to be
  // two of them, which re-rendered the whole layout and page twice per Topbar on
  // every load. Each re-render repeats `/profile` and the page's own API calls,
  // and that load is what tripped the backend's 429 rate limit.
  // The notice is `hidden md:block`, so only the desktop copy loads it: on a
  // wide screen, and again only if the window is narrowed and widened again.
  // It is checked again once the vendor signs (`AGREEMENT_SIGNED_EVENT`): the
  // topbar is part of the layout and survives the page change after signing,
  // so without this the notice stayed until a full reload.
  const showsAgreement = place === "desktop" && onScreen;
  // `/agreements/current` is null once everything is signed; a SIGNED one
  // needs nothing either.
  const needsSign = !!agreeVersion?.status && agreeVersion.status !== "SIGNED";
  useEffect(() => {
    if (!showsAgreement) return;
    let alive = true;
    const check = async () => {
      try {
        const res = await getCurrentAgreementVersion();
        if (alive) setAgreeVersion(res?.data ?? null);
      } catch (error) {
        console.error("Failed to fetch agreement version:", error);
      }
    };
    check();
    window.addEventListener(AGREEMENT_SIGNED_EVENT, check);
    return () => {
      alive = false;
      window.removeEventListener(AGREEMENT_SIGNED_EVENT, check);
    };
  }, [showsAgreement]);

  return (
    <>
      {/* Hidden on phones: it sat beside the logo with no truncation and was
          cut off mid-word, and widening the header is what pushed the rest of
          the page out of line. The same prompt is on the profile page itself,
          which is where the vendor has to go anyway. */}
      {/* From `xl` only. At 768-1279px it sat in the header's `shrink-0`
          group beside the store name, language, SOS, bell and avatar, and
          pushed the bar ~244px past the edge (audit, 7 Oct 2026). Below `xl`
          the same prompt is in the profile menu. */}
      {needsSign && (
        <button
          type="button"
          onClick={() => router.push("/vendor/agreement")}
          className="hidden xl:inline-flex max-w-[28rem] items-center gap-1.5 truncate rounded-full bg-[#DC3173]/10 px-3 py-1.5 text-sm font-semibold text-[#DC3173] hover:bg-[#DC3173]/15"
        >
          {t("topbar_sign_agreement")}
        </button>
      )}
      {/* Language */}
      <div className="relative z-1002">
        <Select
          value={lang}
          onValueChange={(value: "en" | "pt") => handleLangChange(value)}
        >
          <SelectTrigger
            className={`${compact ? "w-[58px] gap-1 px-2" : "w-[70px]"} hover:border hover:border-[#DC3173]`}
          >
            <SelectValue placeholder="Language" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="en">EN</SelectItem>
            <SelectItem value="pt">PT</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* SOS */}
      <motion.button
        whileHover={{ scale: 1.03 }}
        className="relative flex items-center justify-center w-10 h-10 rounded-lg text-white font-semibold shadow shrink-0"
        style={{
          background: "linear-gradient(90deg,#ff3b30,#ff6b6b)",
          boxShadow: `0 4px 18px ${PRIMARY}33`,
        }}
        onClick={() => setOpenSosModal(true)}
      >
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-lg"
          style={{ background: PRIMARY, opacity: 0.06 }}
          animate={{ scale: [1, 1.25, 1] }}
          transition={{ duration: 1.6, repeat: Infinity }}
        />
        <AlertTriangle size={18} />
      </motion.button>

      {/* Notification */}
      <TopbarNotification active={onScreen} />


      {/* Profile */}
      <div className="relative shrink-0 z-3000">
        <button
          onClick={() => {
            setProfileOpen((s) => !s);
          }}
          className={`flex items-center gap-2 rounded-lg ${compact ? "px-1" : "px-2"} py-1 hover:bg-pink-50 transition`}
        >
          {vendor?.profilePhoto ? (
            <Image
              src={vendor?.profilePhoto}
              alt="avatar"
              width={36}
              height={36}
              className={`rounded-full border-2 border-pink-200 object-cover ${compact ? "w-8 h-8" : "w-9 h-9"}`}
            />
          ) : (
            <div className="flex items-center justify-center rounded-full border-2 border-pink-200 object-cover w-8 h-8">
              <UserIcon size={18} className="text-[#DC3173]" />
            </div>
          )}
          <ChevronDown
            size={16}
            className={`text-gray-700 transition-transform hidden sm:inline ${profileOpen ? "rotate-180" : ""
              }`}
          />
        </button>

        <AnimatePresence>
          {profileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className={`absolute right-0 mt-2 ${needsSign ? "w-60 xl:w-44" : "w-44"} bg-white border border-pink-100 rounded-xl shadow-xl overflow-hidden z-4000`}
            >
              <button
                className="w-full px-4 py-3 flex items-center gap-2 text-gray-700 hover:bg-pink-50"
                onClick={() => {
                  setProfileOpen(false);
                  router.push("/vendor/profile");
                }}
              >
                <User size={16} /> Profile
              </button>

              <div className="border-t border-pink-50" />

              {/* The agreement prompt where the header can't fit it (below `xl`). */}
              {needsSign && (
                <button
                  className="xl:hidden w-full px-4 py-3 text-left text-sm font-semibold text-[#DC3173] hover:bg-pink-50 border-t border-pink-50"
                  onClick={() => {
                    setProfileOpen(false);
                    router.push("/vendor/agreement");
                  }}
                >
                  {t("topbar_sign_agreement")}
                </button>
              )}

              <button
                className="w-full px-4 py-3 flex items-center gap-2 text-red-600 hover:bg-red-50"
                onClick={() => {
                  setProfileOpen(false);
                  logOut();
                }}
              >
                <LogOut size={16} /> Logout
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <SOSModal
        open={openSosModal}
        onOpenChange={(open) => setOpenSosModal(open)}
      />
    </>
  );
}
