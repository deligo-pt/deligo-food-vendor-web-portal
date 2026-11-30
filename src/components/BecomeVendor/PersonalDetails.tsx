"use client";

import { useForm, useWatch } from "react-hook-form";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { useTranslation } from "@/src/hooks/use-translation";
import { updateVendorReq } from "@/src/services/becomeVendor/become-vendor";
import { TVendor } from "@/src/types/vendor.type";
import { personalDetailsValidation } from "@/src/validations/become-vendor/personal-details.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { ArrowLeftCircle, Info, Mail, Phone, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { isPtLandline, ptNationalDigits } from "@/src/utils/ptPhone";

type PersonalForm = {
  firstName: string;
  lastName: string;
  email: string;
  /** The 9 digits after +351. */
  phoneNumber: string;
};

interface IProps {
  onNext?: () => void;
  vendor: TVendor;
}

export default function PersonalDetails({ onNext, vendor }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const form = useForm<PersonalForm>({
    resolver: zodResolver(personalDetailsValidation),
    defaultValues: {
      firstName: vendor?.name?.firstName || "",
      lastName: vendor?.name?.lastName || "",
      email: vendor?.email || "",
      phoneNumber: ptNationalDigits(vendor.contactNumber),
    },
  });

  const { formState: { isSubmitting } } = form;
  const typedPhone = useWatch({ control: form.control, name: "phoneNumber" }) ?? "";
  const landline = isPtLandline(typedPhone);

  const onSubmit = async (data: PersonalForm) => {
    const toastId = toast.loading("Updating...");

    const personalDetails = {
      name: { firstName: data.firstName, lastName: data.lastName },
      contactNumber: data.phoneNumber,
    };

    const result = await updateVendorReq(vendor.userId, personalDetails);

    if (result.success) {
      toast.success(result?.message || "Personal details updated successfully!", {
        id: toastId,
      });

      if (vendor?.role === "SUB_VENDOR") {
        onNext?.();
        return;
      } else {
        router.push("/become-vendor/business-details");
        return;
      }

    }

    if (result?.data?.errorSources) {
      result?.data?.errorSources?.map((err: { path: string, message: string }) => (
        toast.error(err?.message, { id: toastId })
      ));
      return;
    } else {
      toast.error(result.message || "Personal details update failed", {
        id: toastId,
      });
    }
    console.log(result);
  };

  return (
    <div className="flex justify-center items-center min-h-screen py-5 bg-linear-to-br from-pink-50 via-white to-purple-50 px-4">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-lg"
      >
        <Card className="shadow-xl border border-white/60 backdrop-blur-xl bg-white/80 rounded-2xl p-6 relative">
          {vendor?.role !== "SUB_VENDOR" && <div className="absolute top-3 left-0">
            <Button
              onClick={() => router.push("/")}
              variant="link"
              className="inline-flex items-center px-4 text-sm gap-2 text-[#DC3173] p-0 h-4 cursor-pointer"
            >
              <ArrowLeftCircle /> {t("goHome")}
            </Button>
          </div>}
          <CardHeader className="text-center space-y-3">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="flex justify-center"
            >
              <div className="bg-[#DC3173]/10 p-4 rounded-full border border-[#DC3173]/20">
                <User className="w-8 h-8 text-[#DC3173]" />
              </div>
            </motion.div>
            <CardTitle className="text-2xl font-bold text-[#DC3173] tracking-wide">
              {t("personalDetails")}
            </CardTitle>
            <p className="text-gray-500 text-sm">{t("personalDetailsDesc")}</p>
          </CardHeader>

          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-5"
              >
                {/* First Name */}
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="mb-2 block text-sm font-medium text-gray-700">
                        {t("first_name")} <span className="text-red-500">*</span>
                      </FormLabel>

                      <div className="relative">
                        <FormLabel className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                          <User className="text-gray-400 w-5 h-5" />
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t("enter_first_name")}
                            className="pl-10 py-3 text-base focus-visible:ring-2 focus-visible:ring-[#DC3173] focus:border-[#DC3173] transition-all duration-300 rounded-xl"
                            {...field}
                          />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Last Name */}
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="mb-2 block text-sm font-medium text-gray-700">
                        {t("last_name")} <span className="text-red-500">*</span>
                      </FormLabel>

                      <div className="relative">
                        <FormLabel className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                          <User className="text-gray-400 w-5 h-5" />
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t("enter_last_name")}
                            className="pl-10 py-3 text-base focus-visible:ring-2 focus-visible:ring-[#DC3173] focus:border-[#DC3173] transition-all duration-300 rounded-xl"
                            {...field}
                          />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Email */}
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="mb-2 block text-sm font-medium text-gray-700">
                        {t("email")} <span className="text-red-500">*</span>
                      </FormLabel>

                      <div className="relative">
                        <FormLabel className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                          <Mail className="text-gray-400 w-5 h-5" />
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder={t("enter_email")}
                            className="pl-10 py-3 text-base focus-visible:ring-2 focus-visible:ring-[#DC3173] focus:border-[#DC3173] transition-all duration-300 rounded-xl"
                            {...field}
                            disabled
                          />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Phone: Portugal only. A PT mobile (91/92/93/96) or, for a
                    vendor or branch, a PT landline (21–29). */}
                <FormField
                  control={form.control}
                  name="phoneNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="mb-2 block text-sm font-medium text-gray-700">
                        {t("phone_mobile")} <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <div className="flex items-stretch overflow-hidden rounded-xl border border-input transition-all duration-300 focus-within:border-[#DC3173] focus-within:ring-2 focus-within:ring-[#DC3173]">
                          <span className="flex items-center gap-2 border-r border-input bg-gray-50 px-3 text-sm font-medium text-gray-600">
                            <Phone className="h-4 w-4 text-gray-400" />
                            +351
                          </span>
                          <input
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel-national"
                            placeholder="912 345 678"
                            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none"
                            {...field}
                            onChange={(e) => {
                              // A pasted +351 / 00351 number keeps only its 9 digits.
                              const digits = e.target.value.replace(/\D/g, "");
                              const national =
                                digits.length > 9 && digits.startsWith("00351") ? digits.slice(5)
                                  : digits.length > 9 && digits.startsWith("351") ? digits.slice(3)
                                    : digits;
                              field.onChange(national.slice(0, 9));
                            }}
                          />
                        </div>
                      </FormControl>
                      {landline ? (
                        <p className="mt-2 flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          {t("phone_landline_hint")}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-gray-500">{t("phone_pt_hint")}</p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Submit Button */}
                <motion.div
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full font-semibold py-3 rounded-xl bg-linear-to-r from-[#DC3173] to-[#a72b5c] text-white shadow-lg shadow-pink-200 hover:brightness-110 transition-all duration-300 ${isSubmitting ? "cursor-not-allowed opacity-70" : ""}`}
                  >
                    {t("saveContinue")}
                  </Button>
                </motion.div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
