/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import AddonGroupOrder from "./AddonGroupOrder";
import { groupLabel } from "@/src/utils/addonGroup";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/src/hooks/use-translation";
import { getAddOnsGroupReq } from "@/src/services/dashboard/add-ons/add-ons";
import { getAllProductCategoriesReq } from "@/src/services/dashboard/categories/product-categories";
import { getAllTaxesReq } from "@/src/services/dashboard/taxes/taxes";
import { useStore } from "@/src/store/store";
import {
  getProductImage,
  isDefaultProductImage,
} from "@/src/consts/product.const";
import { TMeta, TResponse } from "@/src/types";
import { TAddonGroup } from "@/src/types/add-ons.type";
import { TProductCategory } from "@/src/types/category.type";
import { TProduct } from "@/src/types/product.type";
import { TTax } from "@/src/types/tax.type";
import { catchAsync } from "@/src/utils/catchAsync";
import { updateData } from "@/src/utils/requests";
import { translateObject } from "@/src/utils/translation/translationObject";
import { productValidation } from "@/src/validations/product/product.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ImageIcon,
  LayersIcon,
  PackageIcon,
  PlusIcon,
  SaveIcon,
  StarIcon,
  TagIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import BasicInfoForm from "./BasicInfoForm";
import ImageAndDescriptionForm from "./Image&DescriptionForm";
import PricingForm from "./PricingForm";
import StockInformationForm from "./StockInformationForm";
import AddVariationForm from "./VariationManagement/AddVariationForm";
import AddVaritionOptionForm from "./VariationManagement/AddVaritionOptionForm";
import DeligoMetadata, { type TTwoForOneInfo } from "./DeligoMetadata";
import { createTwoForOneReq, getTwoForOneStateReq, removeTwoForOneReq } from "@/src/services/dashboard/offers/offers";
import TitleHeader from "../../TitleHeader/TitleHeader";
import { applyKind, useCategoryKind } from "./useCategoryKind";
import { useMinDiscountRule } from "@/src/hooks/use-min-discount";
import { isBelowMinDiscount, MIN_DISCOUNT_ERRORS, minDiscountFor } from "@/src/utils/minDiscount";

type FormData = z.infer<typeof productValidation>;

interface IProps {
  prevData: TProduct;
  closeModal: () => void;
  businessTypeSlug: string;
  /**
   * The vendor's categories, when the page already has them (All Items does).
   * With them the category chips show names on the first frame. Without them
   * the form fetches the list after opening, and the chips have nothing to
   * name themselves with until it arrives.
   */
  productCategories?: TProductCategory[];
}

interface IData<T> {
  data: T[];
  meta?: TMeta;
}

export function EditProductForm({
  prevData,
  closeModal,
  businessTypeSlug,
  productCategories,
}: IProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useTranslation();
  const { lang } = useStore();
  const [activeTab, setActiveTab] = useState(0);
  // Which variation form is open on the Add-Ons & Variants tab.
  const [variationForm, setVariationForm] = useState<"group" | "option" | null>(null);

  const tabs = [
    {
      name: t("basic_info"),
      icon: <PackageIcon className="h-5 w-5" />,
    },
    {
      name: t("images"),
      icon: <ImageIcon className="h-5 w-5" />,
    },
    {
      name: t("add_ons_and_variants"),
      icon: <LayersIcon className="h-5 w-5" />,
    },
    {
      name: t("pricing"),
      icon: <TagIcon className="h-5 w-5" />,
    },
    ...(businessTypeSlug !== "restaurant"
      ? [
        {
          name: t("stock"),
          icon: <PackageIcon className="h-5 w-5" />,
        },
      ]
      : []),
    {
      // Translated, like Add Item's tab (was hard-coded English).
      name: t("deligo_metadata"),
      icon: <StarIcon className="h-5 w-5" />,
    },
  ];

  const lastTabIndex = businessTypeSlug !== "restaurant" ? 5 : 4;
  const [addonGroupsData, setAddonsGroupsData] = useState<IData<TAddonGroup>>({
    data: [],
  });
  const [productCategoriesData, setProductCategoriesData] = useState<TProductCategory[]>(
    productCategories ?? [],
  );
  const [taxesData, setTaxesData] = useState<TTax[]>([]);

  // The list only holds active categories. This product's own (main and
  // additional) stay in the picker even when one is switched off, or its chips
  // would show a raw id and the vendor could not keep or change it.
  const pickerCategories = (() => {
    const own = [prevData?.category, ...(prevData?.additionalCategories ?? [])].filter(
      (c): c is NonNullable<typeof c> => Boolean(c?._id),
    );
    const missing = own
      .filter((c) => !productCategoriesData.some((p) => p._id === c._id))
      .map((c) => ({ _id: c._id, name: c.name, slug: "", isActive: false, isDeleted: false }) as TProductCategory);
    return missing.length ? [...productCategoriesData, ...missing] : productCategoriesData;
  })();

  // The product's additional category ids, without its main one: the picker
  // keeps the two apart, so the main must never also be listed as additional.
  const originalAdditionalCategories = (prevData?.additionalCategories || [])
    .map((c) => c?._id)
    .filter((id): id is string => Boolean(id) && id !== prevData?.category?._id);

  const form = useForm<FormData>({
    resolver: zodResolver(productValidation),
    defaultValues: {
      name: prevData?.name || "",
      // Seeded from whichever field the product actually carries, and with the
      // fallback picture filtered out: a product saved without an image gets
      // the admin's default from the API (`isDefaultImage`), and showing that
      // back here presented it as something the vendor had uploaded —
      // deletable, and occupying the one slot so "Replace image" was the only
      // way past it. An empty slot is the truth, and saving leaves the default
      // in place. Products saved under the panel's own earlier defaults (dlgg,
      // dl1) carry no flag, so those URLs are recognised too.
      images: prevData?.isDefaultImage
        ? []
        : [getProductImage(prevData)].filter(
            (url): url is string => Boolean(url) && !isDefaultProductImage(url),
          ),
      description: prevData?.description || "",
      category: prevData?.category?._id || "",
      // Seeded so the picker shows them. Without this, Edit opened with the
      // main category only, and saving never sent them.
      additionalCategories: originalAdditionalCategories,
      price: prevData?.pricing?.price || 0,
      discountType: prevData?.pricing?.discountType ?? "",
      discount: prevData?.pricing?.discount ?? 0,
      taxId: String(prevData?.pricing?.taxId || ""),
      addonGroups: prevData?.addonGroups || [],
      variations: prevData?.variations || [],
      quantity: prevData?.stock?.quantity || 0,
      unit: prevData?.stock?.unit || "",
      availabilityStatus: prevData?.stock?.availabilityStatus || "",
      isFeatured: prevData?.meta?.isFeatured || false,
      sdrApplicable: prevData?.sdr?.applicable === true,
      isAvailableForPreOrder: prevData?.meta?.isAvailableForPreOrder || false,
      // Set from the product's offers once they are read (below).
      isTwoForOne: false,
      isActive: prevData?.meta?.status === "ACTIVE" ? true : false,
      businessTypeSlug,
      currentLang: lang
    },
  });

  /* ----- 2×1 (§10.2): read from the store's offers, changed on save ----- */
  const [twoForOneInfo, setTwoForOneInfo] = useState<TTwoForOneInfo>({ status: "loading" });
  /** The product's own 2×1 offer when the form opened; null when it had none. */
  const [twoForOneOfferId, setTwoForOneOfferId] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!prevData?._id) return;
    getTwoForOneStateReq(prevData._id).then((found) => {
      if (cancelled) return;
      if (!found) {
        setTwoForOneInfo({ status: "unknown" });
        return;
      }
      if (found.state === "locked") {
        setTwoForOneInfo({ status: "locked", reason: found.reason, title: found.title });
        form.setValue("isTwoForOne", true);
        return;
      }
      setTwoForOneOfferId(found.state === "on" ? found.offerId : null);
      form.setValue("isTwoForOne", found.state === "on");
      setTwoForOneInfo({ status: "ready" });
    });
    return () => {
      cancelled = true;
    };
    // Once per product opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prevData?._id]);

  const [tabError, setTabError] = useState(
    tabs.reduce(
      (err, t) => {
        err[t.name] = false;
        return err;
      },
      {} as Record<string, boolean>,
    ),
  );

  const [watchPrice, watchDiscount, watchDiscountType, watchTaxId, watchAddons, watchVariations] =
    useWatch({
      control: form.control,
      name: ["price", "discount", "discountType", "taxId", "addonGroups", "variations"],
    });

  // Food / Drinks from the main category fills VAT and SDR, but only when the
  // category is changed here: opening the product keeps what it has.
  const categoryKind = useCategoryKind(form, pickerCategories, taxesData);

  // The name in the heading, same rule as the create form: the current
  // language's name, falling back to the other so the heading is never blank
  // for a product that only has one translation. Watched rather than read from
  // `prevData`, so renaming the item updates the heading as it is typed.
  const [nameEn, namePt] = useWatch({
    control: form.control,
    name: ["name.en", "name.pt"],
  });
  const productName = (lang === "pt" ? namePt || nameEn : nameEn || namePt)?.trim();
  const headerTitle = productName
    ? `${t("update_item")} - ${productName}`
    : t("update_item");

  const addAddon = (id: string) => {
    if (!form?.getValues("addonGroups")?.includes(id)) {
      const newAddonGroups = [...form?.getValues("addonGroups"), id];
      form.setValue("addonGroups", newAddonGroups);
    }
  };

  // The rank minimum (guide §3.5): fetched fresh when the form opens.
  const minDiscountRule = useMinDiscountRule();
  const pricingTab = tabs.findIndex((tab) => tab.name === t("pricing"));
  const showMinDiscountError = (min: number | null, serverMessage?: string) => {
    form.setError("discount", {
      type: "min",
      message: min !== null ? t("min_discount_error").replaceAll("{min}", String(min)) : serverMessage || t("min_discount_error_generic"),
    });
    if (pricingTab >= 0) setActiveTab(pricingTab);
  };

  const onSubmit = async (data: FormData) => {
    // Rank minimum (guide §3.7): the server checks a product only when its
    // price, discount or discount type changes — restocking alone is fine —
    // so the client does the same. FLAT is never checked.
    {
      const p = prevData?.pricing || {};
      const touched =
        (data.discount ?? 0) !== (p.discount ?? 0) ||
        (data.discountType ?? "") !== (p.discountType ?? "") ||
        (!prevData?.variations?.length && Number(data.price ?? 0) !== Number(p.price ?? 0));
      if (touched && isBelowMinDiscount(minDiscountRule, data.discountType, data.discount ?? 0)) {
        showMinDiscountError(minDiscountFor(minDiscountRule, data.discountType));
        return;
      }
    }
    const toastId = toast.loading("Updating product...");
    setIsSubmitting(true);

    const productData: Record<string, any> = {};

    // Helper to check if a value really changed
    const hasChanged = (current: any, original: any) => {
      // Handle arrays
      if (Array.isArray(current) || Array.isArray(original)) {
        return JSON.stringify(current || []) !== JSON.stringify(original || []);
      }
      // Handle primitive values (including boolean, number, string)
      return current !== original;
    };

    // name & description (with translation)
    // Compared by text: `hasChanged` compares `{ en, pt }` objects by
    // reference, which is always "changed", so every save re-translated both
    // and spent DeepL characters on text nobody touched.
    const textChanged = (current: any, original: any) =>
      (current?.en ?? "") !== (original?.en ?? "") ||
      (current?.pt ?? "") !== (original?.pt ?? "");
    const nameChanged = textChanged(data.name, prevData?.name);
    const descriptionChanged = textChanged(data.description, prevData?.description);

    if (nameChanged || descriptionChanged) {
      const translated = await translateObject(
        {
          ...(nameChanged && { name: data.name }),
          ...(descriptionChanged && { description: data.description }),
        },
        lang
      );

      if (!translated) {
        // Cancelled in the translation dialog: back to the form, nothing saved.
        toast.dismiss(toastId);
        setIsSubmitting(false);
        return;
      }

      if (nameChanged) {
        productData.name = translated.name;
      }
      if (descriptionChanged) {
        productData.description = translated.description;
      }
    }

    // category
    if (hasChanged(data.category, prevData?.category?._id || "")) {
      productData.category = data.category;
    }

    // additional categories: the whole list when it changed (the API's PATCH
    // takes an array, and `[]` clears it)
    if (hasChanged(data.additionalCategories || [], originalAdditionalCategories)) {
      productData.additionalCategories = (data.additionalCategories || []).filter(Boolean);
    }

    // addonGroups
    if (hasChanged(data.addonGroups, prevData?.addonGroups || [])) {
      productData.addonGroups = data.addonGroups;
    }

    // image update
    //
    // Sent as a single `image` string, not `images: [url]`: the API's schema is
    // strict and rejects `images`, which is what made every update fail. Note
    // the asymmetry — `DELETE /products/:productId/images` still takes the
    // array, so `deleteProductImage` is correct as it stands.
    const originalImage = getProductImage(prevData);
    const currentImage = data.images?.[0];

    // Only a new upload is sent. With no `image` the API keeps the stored
    // picture, and removing one goes through `DELETE /products/:id/images`
    // (the uploader), after which the API puts the admin's default back.
    // Never sent empty: the API rejects `""` and `null`.
    if (currentImage && currentImage !== originalImage) {
      productData.image = currentImage;
    }

    // pricing update
    const originalPricing = prevData?.pricing || {};
    const pricingChanged =
      hasChanged(data.discount ?? 0, originalPricing.discount ?? 0) ||
      hasChanged(data.discountType, originalPricing.discountType ?? "") ||
      hasChanged(data.taxId, String(originalPricing.taxId || ""));

    if (pricingChanged) {
      productData.pricing = {};
      if (hasChanged(data.discount ?? 0, originalPricing.discount ?? 0)) {
        productData.pricing.discount = data.discount ?? 0;
      }
      if (hasChanged(data.discountType, originalPricing.discountType ?? "")) {
        productData.pricing.discountType = data.discountType;
      }
      if (hasChanged(data.taxId, String(originalPricing.taxId || ""))) {
        productData.pricing.taxId = data.taxId;
      }
    }

    // meta update
    const originalMeta = prevData?.meta || {};
    const originalStatus = originalMeta.status === "ACTIVE" ? true : false;
    const metaChanged =
      hasChanged(data.isFeatured, originalMeta.isFeatured || false) ||
      hasChanged(data.isAvailableForPreOrder, originalMeta.isAvailableForPreOrder || false) ||
      hasChanged(data.isActive, originalStatus);

    if (metaChanged) {
      productData.meta = {};
      if (hasChanged(data.isFeatured, originalMeta.isFeatured || false)) {
        productData.meta.isFeatured = data.isFeatured;
      }
      if (hasChanged(data.isAvailableForPreOrder, originalMeta.isAvailableForPreOrder || false)) {
        productData.meta.isAvailableForPreOrder = data.isAvailableForPreOrder;
      }
      if (hasChanged(data.isActive, originalStatus)) {
        productData.meta.status = data.isActive === true ? "ACTIVE" : "INACTIVE";
      }
    }

    // SDR — sent only when the vendor changed it, like the other switches.
    if (hasChanged(data.sdrApplicable === true, prevData?.sdr?.applicable === true)) {
      productData.sdr = { applicable: data.sdrApplicable === true };
    }

    // stock
    if (businessTypeSlug !== "restaurant") {
      const originalUnit = prevData?.stock?.unit || "";
      if (hasChanged(data.unit, originalUnit)) {
        productData.stock = { unit: data.unit };
      }
    }

    // price check
    const priceChanged = hasChanged(data.price, prevData?.pricing?.price || 0);

    // 2×1: only when the offers were read and the switch really moved.
    const twoForOneChanged =
      twoForOneInfo.status === "ready" && (data.isTwoForOne === true) !== Boolean(twoForOneOfferId);
    const syncTwoForOne = async () => {
      if (!twoForOneChanged) return;
      if (data.isTwoForOne) {
        const name = (productData.name ?? prevData?.name ?? {}) as { en?: string; pt?: string };
        const res = await createTwoForOneReq(prevData._id, { en: name.en || name.pt || "", pt: name.pt || name.en || "" });
        if (res.success) toast.success(t("two_for_one_created"));
        else toast.warning(t("two_for_one_create_failed").replace("{reason}", res.message || ""), { duration: 10000 });
      } else if (twoForOneOfferId) {
        const res = await removeTwoForOneReq(twoForOneOfferId);
        if (res.success) toast.success(t("two_for_one_removed"));
        else toast.warning(t("two_for_one_remove_failed").replace("{reason}", res.message || ""), { duration: 10000 });
      }
    };

    // final validation
    const hasAnyChange = Object.keys(productData).length > 0 || priceChanged;

    if (!hasAnyChange && twoForOneChanged) {
      // Only the 2×1 switch moved: nothing to send for the product itself.
      toast.dismiss(toastId);
      await syncTwoForOne();
      setActiveTab(0);
      setTabError({});
      router.refresh();
      closeModal();
      setIsSubmitting(false);
      return;
    }

    if (!hasAnyChange) {
      // The picture was deleted through the uploader, which already called the
      // image-delete endpoint itself — so there is nothing left for the save to
      // send, and "no changes" would be the wrong thing to say about it.
      const onlyTheImageWasDeleted = Boolean(originalImage) && !currentImage;

      if (onlyTheImageWasDeleted) {
        toast.success("Image removed successfully", { id: toastId });
      } else {
        toast.info("No changes detected", { id: toastId });
      }

      setActiveTab(0);
      setTabError({});
      router.refresh();
      closeModal();
      setIsSubmitting(false);
      return;
    }

    const result = await catchAsync<TProduct>(async () => {
      return (await updateData(
        `/products/${prevData?.productId}`,
        productData
      )) as unknown as TResponse<TProduct>;
    });

    if (result.success) {
      await syncTwoForOne();
      if (
        (result?.data?.variations?.length === 0 || !result?.data?.variations) &&
        priceChanged
      ) {
        const pricingResult = await catchAsync<unknown>(async () => {
          return (await updateData(
            `/products/update-inventory-and-pricing/${prevData?.productId}`,
            { newPrice: data.price }
          )) as unknown as TResponse<unknown>;
        });

        if (pricingResult.success) {
          toast.success("Product updated successfully!", { id: toastId });
          setActiveTab(0);
          setTabError({});
          router.refresh();
          closeModal();
          return;
        }

        // The price is saved separately, so the rest is already saved here.
        // Its failure used to be ignored and reported as success; the rank
        // minimum makes it a real case (guide §3.7: inventory/pricing is
        // checked too).
        router.refresh();
        const pricingKey = (pricingResult.data as { errorKey?: string } | undefined)?.errorKey;
        if (pricingKey === MIN_DISCOUNT_ERRORS.single) {
          toast.dismiss(toastId);
          showMinDiscountError(null, pricingResult.message);
        } else {
          toast.error(pricingResult.message || t("price_update_failed"), { id: toastId });
        }
        setIsSubmitting(false);
        return;
      }

      toast.success("Product updated successfully!", { id: toastId });
      setActiveTab(0);
      setTabError({});
      router.refresh();
      closeModal();
      return;
    }

    const errorKey = (result.data as { errorKey?: string } | undefined)?.errorKey;
    if (errorKey === MIN_DISCOUNT_ERRORS.single) {
      // The switch was turned on after the form opened: the server's message
      // carries the minimum ("at least 25%").
      toast.dismiss(toastId);
      showMinDiscountError(null, result.message);
      setIsSubmitting(false);
      return;
    }
    toast.error(result.message || "Product update failed", { id: toastId });
    setIsSubmitting(false);
  };

  const getAddonsGroups = async ({ limit = 10 }) => {
    const result = await catchAsync<TAddonGroup[]>(async () => {
      return (await getAddOnsGroupReq({ limit }, lang)) as unknown as TResponse<
        TAddonGroup[]
      >;
    });

    if (result.success) {
      setAddonsGroupsData({
        data: result.data,
        meta: result.meta,
      });
    }
  };

  const getProductCategories = async () => {
    const result = await catchAsync<TProductCategory[]>(async () => {
      return (await getAllProductCategoriesReq()) as unknown as TResponse<TProductCategory[]>;
    });

    if (result.success) {
      setProductCategoriesData(result.data);
    }
  };

  const getTaxes = async ({ limit = 10 }) => {
    const result = await catchAsync(async () => {
      return await getAllTaxesReq({ limit })
    });

    if (result.success) {
      setTaxesData(result.data);
    }
  };

  useEffect(() => {
    // All of the store's groups: with 10, an 11th group could not be picked.
    (() => getAddonsGroups({ limit: 200 }))();
    // Only when the page didn't hand them in (see `productCategories`).
    if (!productCategories?.length) (() => getProductCategories())();
    (() => getTaxes({ limit: 10 }))();
  }, []);

  useEffect(() => {
    const errors = Object.entries(form.formState?.errors)?.filter(
      (er) => er?.[1]?.message,
    );
    if (errors.length > 0) {
      const newErrors = tabs.reduce(
        (err, t) => {
          err[t.name] = false;
          return err;
        },
        {} as Record<string, boolean>,
      );

      errors.forEach(([key]) => {
        switch (key) {
          case "name":
          case "brand":
          case "description":
          case "category":
          case "additionalCategories":
            newErrors[t("basic_info")] = true;
            return;
          case "price":
          case "discount":
          case "taxId":
            newErrors[t("pricing")] = true;
            return;
          case "quantity":
          case "unit":
          case "availabilityStatus":
            newErrors[t("stock")] = true;
            return;
        }
      });

      setTabError(newErrors);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.formState?.errors]);

  return (
    <div className="">
      <motion.div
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
        className="bg-white overflow-hidden"
      >
        <TitleHeader
          title={headerTitle}
          subtitle={t("update_product_details")}
          extraComponent={
            <motion.button
              whileHover={{
                scale: 1.05,
              }}
              whileTap={{
                scale: 0.98,
              }}
              type="submit"
              disabled={isSubmitting}
              onClick={() => form.handleSubmit(onSubmit)()}
              className="px-6 py-2 bg-[#DC3173] hover:bg-[#B02458] text-white rounded-lg flex items-center space-x-2 shadow-lg shadow-pink-200/50"
            >
              <SaveIcon className="h-5 w-5" />
              <span>{t("save_product")}</span>
            </motion.button>
          }
        />
        <div className="flex flex-col md:flex-row">
          {/* Tabs */}
          <div className="md:w-52 lg:w-64 bg-gray-50 p-4">
            <div className="space-y-1">
              {tabs.map((tab, index) => (
                <motion.button
                  key={tab.name}
                  whileHover={{
                    scale: 1.02,
                  }}
                  whileTap={{
                    scale: 0.98,
                  }}
                  onClick={() => setActiveTab(index)}
                  className={cn(
                    "w-full flex items-center space-x-2 px-4 py-3 rounded-lg text-left",
                    activeTab === index
                      ? "bg-[#DC3173] text-white"
                      : tabError[tab.name]
                        ? "bg-destructive/20 text-destructive"
                        : "hover:bg-gray-100 text-gray-700",
                  )}
                >
                  {tab.icon}
                  <span>{tab.name}</span>
                </motion.button>
              ))}
            </div>
          </div>
          {/* Form */}
          <div className="flex-1 p-6">
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-8"
              >
                {/* Basic Info Tab */}
                {activeTab === 0 && (
                  <BasicInfoForm
                    form={form as any}
                    productCategories={pickerCategories}
                    selectedLanguage={lang}
                  />
                )}
                {/* Images Tab */}
                {activeTab === 1 && (
                  <ImageAndDescriptionForm
                    form={form}
                    selectedLanguage={lang}
                    productId={prevData?.productId}
                  />
                )}
                {/* Add-Ons & Variants Tab */}
                {activeTab === 2 && (
                  <motion.div
                    initial={{
                      opacity: 0,
                    }}
                    animate={{
                      opacity: 1,
                    }}
                    transition={{
                      duration: 0.3,
                    }}
                    className="space-y-6"
                  >
                    <h2 className="text-xl font-semibold text-gray-800">
                      {t("add_ons_and_variants")}
                    </h2>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t("add_ons")}
                      </label>
                      {/* Picked Extra groups, in the order customers see them (plan.md §11.6). */}
                      <AddonGroupOrder
                        ids={watchAddons ?? []}
                        groups={addonGroupsData?.data}
                        lang={lang as "en" | "pt"}
                        onChange={(ids) => form.setValue("addonGroups", ids, { shouldDirty: true })}
                        t={t}
                      />
                      <FormField
                        control={form.control}
                        name="addonGroups"
                        render={({ fieldState }) => (
                          <FormItem className="gap-1">
                            <FormControl>
                              <Select value="" onValueChange={(val) => addAddon(val)}>
                                <SelectTrigger
                                  className={cn(
                                    "w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-0! foce focus:border-[#DC3173]! outline-none inset-0 h-10!",
                                    fieldState.invalid
                                      ? "border-destructive"
                                      : "border-gray-300",
                                  )}
                                >
                                  <SelectValue placeholder={t("choose_add_on")} />
                                </SelectTrigger>
                                <SelectContent>
                                  {addonGroupsData?.data?.map((group) => (
                                    <SelectItem
                                      key={group._id}
                                      value={group._id}
                                    >
                                      {/* The vendor's own name for the group; customers see its title. */}
                                      {groupLabel(group, lang)}
                                    </SelectItem>
                                  ))}
                                  {addonGroupsData?.data?.length === 0 && (
                                    <p className='italic text-sm text-gray-500 text-center'>{t("no_add_ons_found")}</p>
                                  )}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Variations are saved through the variation API, straight
                        away — the product update (`PATCH /products/:id`)
                        rejects a `variations` key, so Save Product cannot
                        carry them. Same forms and one-group rule as the
                        Variation Management page; renaming, prices and
                        deleting stay there. */}
                    <div className="space-y-2 ">
                      <label className="block mb-1">{t("variations")}</label>
                      <div>
                        {watchVariations?.length > 0 ? (
                          watchVariations?.map((variation, i) => (
                            <div
                              key={i}
                              className="relative p-4 border rounded-md bg-gray-50 mb-4"
                            >
                              <div>
                                {t("name")}: {variation.name?.[lang]}
                              </div>
                              <div className="flex flex-wrap gap-2 items-center">
                                {t("options")}:{" "}
                                {variation.options?.map((option, i2) => (
                                  <div
                                    key={i2}
                                    className="flex items-center bg-[#DC3173] bg-opacity-10 text-white px-3 py-1 rounded-full"
                                  >
                                    <span>{option.label?.[lang]}</span>
                                    <span className="ml-2">
                                      ({option.price}&nbsp;€)
                                    </span>
                                  </div>
                                ))}
                              </div>
                              {i === 0 && variationForm === "option" && (
                                <AddVaritionOptionForm
                                  embedded
                                  productId={prevData?.productId}
                                  variationName={variation.name}
                                  businessTypeSlug={businessTypeSlug as "store" | "restaurant"}
                                  onCancel={() => setVariationForm(null)}
                                  onAdded={(product) =>
                                    product?.variations && form.setValue("variations", product.variations)
                                  }
                                  t={t}
                                />
                              )}
                            </div>
                          ))
                        ) : (
                          variationForm !== "group" && (
                            <p className="text-sm text-gray-500">
                              {t("no_variations")}
                            </p>
                          )
                        )}
                      </div>

                      {(watchVariations?.length ?? 0) === 0 && variationForm === "group" && (
                        <AddVariationForm
                          embedded
                          productId={prevData?.productId}
                          businessTypeSlug={businessTypeSlug as "store" | "restaurant"}
                          onCancel={() => setVariationForm(null)}
                          onAdded={(product) =>
                            product?.variations && form.setValue("variations", product.variations)
                          }
                        />
                      )}

                      {variationForm === null && (
                        <button
                          type="button"
                          onClick={() =>
                            setVariationForm((watchVariations?.length ?? 0) > 0 ? "option" : "group")
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#DC3173] bg-[#DC3173]/10 rounded-lg hover:bg-[#DC3173]/30 transition-colors"
                        >
                          <PlusIcon size={14} />
                          {(watchVariations?.length ?? 0) > 0
                            ? t("variation_add_option_to").replace(
                              "{name}",
                              watchVariations?.[0]?.name?.[lang] ?? "",
                            )
                            : t("add_variation")}
                        </button>
                      )}

                      {(watchVariations?.length ?? 0) > 0 && (
                        <p className="text-sm font-medium text-[#DC3173]">
                          {t("variation_one_group_note")}
                        </p>
                      )}

                      {(watchVariations?.length ?? 0) > 0 && <div className="flex items-start gap-3 p-4 rounded-xl border border-[#DC3173] bg-[#DC3173]/20">
                        <div className="shrink-0 mt-0.5">
                          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#DC3173] text-white text-xs font-bold select-none">
                            !
                          </span>
                        </div>

                        <p className="text-[#DC3173] text-sm font-medium italic leading-relaxed">
                          {t("variation_prices_note")}
                        </p>
                      </div>}
                    </div>
                  </motion.div>
                )}
                {/* Pricing Tab */}
                {activeTab === 3 && (
                  <PricingForm
                    form={form}
                    taxesData={taxesData}
                    watchDiscount={watchDiscount}
                    watchPrice={watchPrice}
                    watchVariations={watchVariations}
                    watchTaxId={watchTaxId}
                    watchDiscountType={watchDiscountType}
                    minDiscountRule={minDiscountRule}
                    categoryKind={categoryKind}
                    onApplyKind={() => categoryKind && applyKind(form, categoryKind, taxesData)}
                  />
                )}
                {/* Stock Tab */}
                {businessTypeSlug !== "restaurant" && activeTab === 4 && (
                  <StockInformationForm
                    form={form}
                    watchVariations={watchVariations}
                  />
                )}
                {/* DeliGo Metadata Tab */}
                {activeTab === lastTabIndex && (
                  <DeligoMetadata
                    form={form}
                    twoForOne={twoForOneInfo}
                  />
                )}
                {/* Previous / Next on the right (5 Dec 2026), like the admin
                    panel. Each grays out and is disabled at its end: Previous on
                    the first tab, Next on the last (it used to disappear). Save
                    stays in the header. */}
                <div className="flex justify-end gap-3 pt-6">
                  <motion.button
                    whileHover={activeTab === 0 ? undefined : { scale: 1.02 }}
                    whileTap={activeTab === 0 ? undefined : { scale: 0.98 }}
                    type="button"
                    onClick={() => activeTab > 0 && setActiveTab(activeTab - 1)}
                    disabled={activeTab === 0}
                    className={`px-6 py-2 rounded-lg flex items-center space-x-2 transition-colors ${activeTab === 0
                      ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                      : "bg-[#DC3173] hover:bg-[#B02458] text-white"
                      }`}
                  >
                    <ChevronLeftIcon className="h-4 w-4" />
                    <span>{t("previous")}</span>
                  </motion.button>
                  <motion.button
                    whileHover={activeTab === lastTabIndex ? undefined : { scale: 1.02 }}
                    whileTap={activeTab === lastTabIndex ? undefined : { scale: 0.98 }}
                    type="button"
                    onClick={() => activeTab < lastTabIndex && setActiveTab(activeTab + 1)}
                    disabled={activeTab === lastTabIndex}
                    className={`px-6 py-2 rounded-lg flex items-center space-x-2 transition-colors ${activeTab === lastTabIndex
                      ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                      : "bg-[#DC3173] hover:bg-[#B02458] text-white"
                      }`}
                  >
                    <span>{t("next")}</span>
                    <ChevronRightIcon className="h-4 w-4" />
                  </motion.button>
                </div>
              </form>
            </Form>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
