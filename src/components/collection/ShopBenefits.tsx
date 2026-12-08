import Link from "next/link";
import { SHIPPING } from "@/config/shipping";

/** Benefits strip under the shop grid: shipping, returns, warranty, payments (facts match the policies). */
const ITEMS = [
  {
    body: `$${Number(SHIPPING.standardPrice)} flat rate, ${SHIPPING.standardDays.min}–${SHIPPING.standardDays.max} business days from ${SHIPPING.shipsFrom.split(",")[0]}, Indiana.`,
    href: "/policies/shipping-policy",
    title: "Ships Fast",
  },
  { body: "Not the right fit? Send it back within 30 days.", href: "/policies/refund-policy", title: "30-Day Returns" },
  { body: "Every set is backed for a full year.", title: "1-Year Warranty" },
  { body: "4 interest-free payments or monthly plans with Shop Pay.", title: "Pay Over Time" },
];

export function ShopBenefits() {
  return (
    <ul className="nwg-shop-benefits">
      {ITEMS.map((item) => (
        <li key={item.title}>
          <p className="nwg-shop-benefits__title">{item.title}</p>
          <p className="nwg-shop-benefits__body">
            {item.body}
            {item.href ? <> <Link href={item.href}>Details</Link></> : null}
          </p>
        </li>
      ))}
    </ul>
  );
}
