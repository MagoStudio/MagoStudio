import { PriceOption } from "@schemas/price";
import { TFunction } from "i18next";

export const getPackDiscountSubtitle = (
  pack: Pick<PriceOption, "discount">,
  t: TFunction
): string | undefined => {
  const hasPackDiscount = pack.discount > 0;
  if (!hasPackDiscount) return undefined;
  return t("payment.pack_discount.description", { discount: pack.discount });
};
