import { validateLocalizedField } from "@/src/consts/validation.const";
import z from "zod";

const MAX_TEXT = 50;

const localizedTextSchema = z.object({
  en: z.string().optional(),
  pt: z.string().optional(),
});

/**
 * Length limit for the language on screen only. The other one is filled by the
 * translator and has no box to fix it in, so an error there would block saving
 * with nothing highlighted (18 Dec 2026).
 */
const checkLength = (
  value: { en?: string; pt?: string } | undefined,
  lang: "en" | "pt",
  ctx: z.RefinementCtx,
  path: (string | number)[],
) => {
  if ((value?.[lang]?.trim().length ?? 0) > MAX_TEXT) {
    ctx.addIssue({ code: "custom", path: [...path, lang], message: "addon_error_too_long" });
  }
};

// Whole containers, at least one — the backend rejects 0 and 1.5.
const addonSdrSchema = z.object({
  applicable: z.boolean(),
  containerCount: z
    .number("Containers must be a number")
    .int("Containers must be a whole number")
    .min(1, "At least 1 container"),
});

export const createAddonOptionValidationSchema = z.object({
  name: localizedTextSchema,
  // €0 is allowed — a free add-on (extra napkins, no onion), same as the
  // create-group form. Checked against the backend 19 Oct 2026: `add-option`,
  // the cart and checkout all accept `price: 0`. An empty box is still
  // "required" (`undefined` fails `z.number`), never a silent €0.
  price: z.number("Price is required").min(0, "Price cannot be negative"),
  tax: z.string().nonempty("Tax is required"),
  sdr: addonSdrSchema,

  currentLang: z.enum(["en", "pt"]),
})
  .superRefine((data, ctx) => {
    validateLocalizedField(
      data.name,
      data.currentLang,
      ctx,
      ["name"],
      "Name is required"
    );
    checkLength(data.name, data.currentLang, ctx, ["name"]);
  });

export const createAddonGroupValidationSchema = z.object({

  title: localizedTextSchema,
  // Optional (24 Nov 2026); see presentText for what is sent.
  name: localizedTextSchema.optional(),

  minSelectable: z
    .number("Minimum selection must be a number")
    .min(0, "Minimum selection cannot be negative"),

  maxSelectable: z
    .number("Maximum selection must be a number")
    .min(1, "Maximum selection must be at least 1"),

  options: z
    .array(
      z.object({
        name: localizedTextSchema,
        price: z
          .number("Price must be a number")
          .min(0, "Price cannot be negative"),
        tax: z.string().min(1, "addon_error_tax_required"),
        // The option's id on the server. `PATCH /add-ons/:id` updates the
        // option with this sku and adds any option without one, so an
        // edited option must keep it or it is saved a second time.
        sku: z.string().optional(),
        sdr: addonSdrSchema,
      })
    )
    .min(1, "addon_error_no_options"),
  optionName: z.string().optional(),
  optionPrice: z.number().min(0).optional(),
  optionTax: z.string().optional(),

  currentLang: z.enum(["en", "pt"]),
})
  .superRefine((data, ctx) => {
    validateLocalizedField(
      data.title,
      data.currentLang,
      ctx,
      ["title"],
      "addon_error_title_required"
    );
    checkLength(data.title, data.currentLang, ctx, ["title"]);
    checkLength(data.name, data.currentLang, ctx, ["name"]);

    data.options.forEach((option, index) => {
      validateLocalizedField(
        option.name,
        data.currentLang,
        ctx,
        ["options", index, "name"],
        "addon_error_option_name_required"
      );
      checkLength(option.name, data.currentLang, ctx, ["options", index, "name"]);
    });
  })
  .refine((data) => data.minSelectable <= data.maxSelectable, {
    message: "addon_error_min_over_max",
    path: ["minSelectable"],
  })
  .refine((data) => data.maxSelectable <= data.options.length, {
    message: "addon_error_max_over_options",
    path: ["maxSelectable"],
  })
  .refine((data) => data.options.length >= 1, {
    message: "addon_error_no_options",
    path: ["optionTax"],
  });

