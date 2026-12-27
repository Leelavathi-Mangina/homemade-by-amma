import { Package, Tags, ClipboardList } from "lucide-react";
import DashboardCard from "./DashboardCard";

export default function DashboardGrid() {
  const cards = [
    {
      title: "Orders",
      description: "Manage orders, preparation and refunds.",
      icon: <ClipboardList className="text-amber-700" size={36} />,
      href: "/admin/orders",
    },
    {
      title: "Products",
      description: "Add, update and manage homemade products.",
      icon: <Package className="text-amber-700" size={36} />,
      href: "/admin/products",
    },
    {
      title: "Categories",
      description: "Manage product categories and availability.",
      icon: <Tags className="text-amber-700" size={36} />,
      href: "/admin/categories",
    },
  ];

  return (
    <div className="grid gap-5 md:grid-cols-3">
      {cards.map((card) => (
        <DashboardCard key={card.title} {...card} />
      ))}
    </div>
  );
}
