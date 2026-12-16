"use client";

import { getMinDiscountRuleReq } from "@/src/services/dashboard/profile/profile.service";
import { NO_MIN_DISCOUNT, TMinDiscountRule } from "@/src/utils/minDiscount";
import { useEffect, useState } from "react";

/**
 * The minimum-discount rule for the signed-in vendor or branch, fetched once
 * when the form mounts. Until it arrives (or if it fails) nothing is checked
 * on the client; the server still is.
 */
export function useMinDiscountRule(): TMinDiscountRule {
  const [rule, setRule] = useState<TMinDiscountRule>(NO_MIN_DISCOUNT);
  useEffect(() => {
    let alive = true;
    getMinDiscountRuleReq()
      .then((r) => alive && setRule(r))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return rule;
}
