import {
  AlertCircle,
  Award,
  BarChart2,
  EuroIcon,
  FileText,
  Gift,
  Home,
  Layers,
  LayoutDashboard,
  MessageCircle,
  Settings,
  ShoppingBag,
  SquareChartGantt,
  SquaresSubtract,
  Star,
} from "lucide-react";

type TFunction = (key: string) => string;

/**
 * The sidebar's sections.
 *
 * `isBranch` hides Branch Management: a branch cannot have branches of its own,
 * and the section offered it "Add Branch" / "All Branches" regardless. Only the
 * menu is hidden — `/vendor/branches` is still reachable by URL, which is the
 * proxy's job to close if that is wanted.
 */
export const getNavItems = (
  t: TFunction,
  businessType?: string,
  isBranch?: boolean,
) => {
  return [
    {
      id: "home",
      title: t("home"),
      icon: <Home size={18} />,
      path: "/",
    },
    {
      id: "dashboard",
      title: t("dashboard"),
      icon: <LayoutDashboard size={18} />,
      path: "/vendor/dashboard",
    },
    ...(isBranch
      ? []
      : [
          {
            id: "branches",
            title: t("branch_management"),
            icon: <SquaresSubtract size={18} />,
            items: [
              { name: t("add_branch"), path: "/vendor/branches/add" },
              { name: t("all_branches"), path: "/vendor/branches" },
            ],
          },
        ]),
    {
      id: "orders",
      title: t("orders"),
      icon: <ShoppingBag size={18} />,
      items: [
        { name: t("all_orders"), path: "/vendor/all-orders" },
        { name: t("pending_with_delivery"), path: "/vendor/pending-with-delivery" },
        { name: t("pending_with_self_pickup"), path: "/vendor/pending-with-self" },
        { name: t("cancelled"), path: "/vendor/cancelled" },
        { name: t("completed"), path: "/vendor/completed" },
      ],
    },
    {
      id: "product-categories",
      title: t("product_categories"),
      icon: <SquareChartGantt size={18} />,
      items: [
        {
          name: t("add_product_categories"),
          path: "/vendor/product-categories/add",
        },
        {
          name: t("all_product_categories"),
          path: "/vendor/product-categories/all",
        },
      ],
    },
    {
      id: "menu",
      title: t("menu_items"),
      icon: <Layers size={18} />,
      items: [
        // { name: t("create_menu"), path: "/vendor/menu/create" },
        // { name: t("all_menus"), path: "/vendor/menu/all" },
        { name: t("add_new_item"), path: "/vendor/add-item" },
        { name: t("all_items"), path: "/vendor/all-items" },
        { name: t("import_items"), path: "/vendor/items/import" },
        { name: t("update_discounts"), path: "/vendor/items/apply-decrease" },
        { name: t("increase_prices"), path: "/vendor/items/apply-increase" },
        ...(businessType === "store"
          ? [{ name: t("stock_management"), path: "/vendor/stock" }]
          : []),
        { name: t("variation_management"), path: "/vendor/variation-management" },
        { name: t("add_ons"), path: "/vendor/addons" },
        { name: t("ingredients"), path: "/vendor/ingredients" },
        { name: t("my_ingredient_orders"), path: "/vendor/ingredients/my-orders" },
      ],
    },
    {
      id: "payments",
      title: t("payments_earnings"),
      icon: <EuroIcon size={18} />,
      items: [
        { name: t("earnings_summary"), path: "/vendor/earnings" },
        { name: t("payouts"), path: "/vendor/payouts" },
        { name: t("transaction_history"), path: "/vendor/transactions" },
        // POS rental / installment charges: branches are never charged.
        ...(isBranch ? [] : [{ name: t("pos_charges"), path: "/vendor/pos-charges" }]),
      ],
    },
    {
      id: "analytics",
      title: t("analytics_insights"),
      icon: <BarChart2 size={18} />,
      items: [
        { name: t("customer_insights"), path: "/vendor/customer-insights" },
        { name: t("order_trends"), path: "/vendor/order-trends" },
        { name: t("sales_analytics"), path: "/vendor/sales-analytics" },
        { name: t("top_performing_items"), path: "/vendor/top-items" },
      ],
    },
    {
      id: "reviews",
      title: t("reviews_ratings"),
      icon: <Star size={18} />,
      items: [
        { name: t("customer_reviews"), path: "/vendor/reviews" },
        { name: t("rating_summary"), path: "/vendor/rating-summary" },
      ],
    },
    {
      id: "offers",
      title: t("offers_coupons"),
      icon: <Gift size={18} />,
      items: [
        { name: t("create_new_offer"), path: "/vendor/create-offer" },
        { name: t("all_offers"), path: "/vendor/offers" },
        { name: t("active_offers"), path: "/vendor/active-offers" },
        { name: t("inactive_offers"), path: "/vendor/inactive-offers" },
        { name: t("coupon_analytics"), path: "/vendor/coupon-analytics" },
      ],
    },
    {
      // Referral, points & rewards (4 Nov 2026). A branch has its own points
      // and sees the Vendor rewards, but the referral stats endpoint refuses
      // SUB_VENDOR, so only "Refer & earn" is left out for branches (the
      // proxy also sends a branch away from `/vendor/referrals`).
      id: "loyalty",
      title: t("loyalty_nav_group"),
      icon: <Award size={18} />,
      items: [
        ...(isBranch
          ? []
          : [{ name: t("loyalty_nav_referrals"), path: "/vendor/referrals" }]),
        { name: t("loyalty_nav_points"), path: "/vendor/points" },
        { name: t("loyalty_nav_rewards"), path: "/vendor/rewards" },
      ],
    },
    {
      id: "reports",
      title: t("reports"),
      icon: <FileText size={18} />,
      items: [
        { name: t("customer_report"), path: "/vendor/customer-report" },
        { name: t("sales_report"), path: "/vendor/sales-report" },
        { name: t("tax_report"), path: "/vendor/tax-report" },
      ],
    },
    {
      id: "settings",
      title: t("settings"),
      icon: <Settings size={18} />,
      items: [
        { name: t("schedule_page_title"), path: "/vendor/opening-hours" },
        { name: t("change_password"), path: "/vendor/change-password" },
        { name: t("notifications"), path: "/vendor/notifications" },
      ],
    },
    {
      id: "support",
      title: t("support_center"),
      icon: <MessageCircle size={18} />,
      items: [
        { name: t("chat_with_support"), path: "/vendor/chat-support" },
        { name: t("contact_support"), path: "/vendor/contact-support" },
      ],
    },
    {
      id: "sos",
      title: t("sos_emergency"),
      icon: <AlertCircle size={18} />,
      items: [
        {
          name: t("all_sos_alerts"),
          path: "/vendor/all-sos-alerts",
        },
      ],
    },
  ];
};
