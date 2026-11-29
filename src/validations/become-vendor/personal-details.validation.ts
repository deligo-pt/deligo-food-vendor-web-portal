import { isAllowedVendorPhone, normalizePtPhone } from "@/src/utils/ptPhone";
import { z } from "zod";

export const personalDetailsValidation = z
  .object({
    firstName: z
      .string()
      .min(2, "First name must be at least 2 characters long")
      .max(30, "First name must be at most 30 characters long")
      .nonempty("First name is required"),

    lastName: z
      .string()
      .min(2, "Last name must be at least 2 characters long")
      .max(30, "Last name must be at most 30 characters long")
      .nonempty("Last name is required"),

    email: z.email("Invalid email address").nonempty("Email is required"),

    // The 9 digits after +351 (shown beside the box). Vendors and branches may
    // use a PT mobile (91/92/93/96) or a PT landline (21–29); any other
    // country used to be accepted here and was then refused by the API.
    phoneNumber: z
      .string()
      .nonempty("phone_required")
      .refine((value) => isAllowedVendorPhone(value), { message: "phone_invalid_pt" }),
  })
  .transform((data) => ({ ...data, phoneNumber: normalizePtPhone(data.phoneNumber) }));
