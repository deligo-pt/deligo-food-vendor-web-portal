"use server";

import { serverRequest } from "@/lib/serverFetch";
import { TAddonGroup, TAddonOptionSdr } from "@/src/types/add-ons.type";
import { catchAsync } from "@/src/utils/catchAsync";

export const getAddOnsGroupReq = async ({ limit = 10 }, lang: "en" | "pt") => {
  return catchAsync<TAddonGroup>(async () => {
    return await serverRequest.get("/add-ons", {
      params: { limit },
      headers: {
        "Accept-Language": lang
      }
    });
  });
};

export const createAddOnsGroup = async (data: Partial<TAddonGroup>) => {
  return catchAsync<TAddonGroup>(async () => {
    return await serverRequest.post("/add-ons/create-group", {
      data,
    });
  });
};

export const updateAddOnsGroup = async (
  id: string,
  data: Partial<TAddonGroup>,
) => {
  return catchAsync<TAddonGroup>(async () => {
    return await serverRequest.patch(`/add-ons/${id}`, {
      data,
    });
  });
};

export const addOptionInGroup = async (
  groupId: string,
  data: { name: { en?: string; pt?: string }; price: number; tax: string; sdr?: TAddonOptionSdr },
) => {
  return catchAsync<null>(async () => {
    return await serverRequest.patch(`/add-ons/${groupId}/add-option`, {
      data,
    });
  });
};

/** Turn one option on or off (the API needs the new state, 25 Nov 2026). */
export const toggleOptionStatus = async (groupId: string, optionSku: string, isActive: boolean) => {
  return catchAsync<null>(async () => {
    return await serverRequest.patch(`/add-ons/${groupId}/toggle-option-status`, {
      data: { optionSku, isActive },
    });
  });
};

/** Soft delete a whole group: it leaves the lists but stays for old orders. */
export const deleteAddOnsGroup = async (groupId: string) => {
  return catchAsync<null>(async () => {
    return await serverRequest.delete(`/add-ons/${groupId}/soft-delete`);
  });
};

export const deleteOptionFromGroup = async (
  groupId: string,
  optionSku: string,
) => {
  return catchAsync<null>(async () => {
    return await serverRequest.delete(`/add-ons/${groupId}/delete-option`, {
      data: { optionSku },
    });
  });
};

/**
 * One add-on group, for the customer-style preview on Products → View
 * (3 Dec 2026). Products carry only the group ids.
 */
export const getAddonGroupReq = async (id: string) => {
  return catchAsync<TAddonGroup>(async () => {
    return await serverRequest.get(`/add-ons/${id}`);
  });
};

/**
 * Save the order of a group's options (backend 5 Dec 2026). Every option's
 * sku, inactive ones too, each once — else 400 ADDON_OPTION_ORDER_INVALID;
 * 409 ADDON_GROUP_CHANGED when the group changed meanwhile.
 */
export const reorderAddonOptions = async (groupId: string, optionSkus: string[]) => {
  return catchAsync<TAddonGroup>(async () => {
    return await serverRequest.patch(`/add-ons/${groupId}/reorder-options`, {
      data: { optionSkus },
    });
  });
};
