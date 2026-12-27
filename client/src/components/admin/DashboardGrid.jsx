import { Package, Tags, ClipboardList, Settings, MessageSquare } from "lucide-react";
import DashboardCard from "./DashboardCard";

export default function DashboardGrid() {
  const cards = [
    {
      title: "Enquiries",
      description: "View and respond to customer enquiries.",
      icon: <MessageSquare className="text-amber-700" size={36} />,
      href: "/admin/enquiries",
    },
    {
      title: "Business Settings",
      description: "Update contact details and the home page photograph.",
      icon: <Settings className="text-amber-700" size={36} />,
      href: "/admin/settings",
    },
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
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => (
        <DashboardCard key={card.title} {...card} />
      ))}
    </div>
  );
}
