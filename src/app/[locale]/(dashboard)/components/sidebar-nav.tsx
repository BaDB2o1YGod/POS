"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { motion } from "framer-motion";
import { Package, LayoutDashboard, ShoppingCart, Users, Tag, ClipboardList } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { key: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "pos", href: "/pos", icon: ShoppingCart },
  { key: "inventory", href: "/inventory", icon: Package },
  { key: "promotions", href: "/promotions", icon: Tag },
  { key: "customers", href: "/customers", icon: Users },
  { key: "audit", href: "/audit", icon: ClipboardList },
];

export default function SidebarNav({ role = "CASHIER" }: { role?: string }) {
  const pathname = usePathname();
  const t = useTranslations("nav");

  const filteredItems = navItems.filter((item) => {
    if (role === "CASHIER") {
      return item.key === "pos" || item.key === "customers";
    }
    return true; // OWNER and MANAGER can see everything
  });

  return (
    <nav className="space-y-1 relative">
      {filteredItems.map((item) => {
        const isActive = pathname === item.href || (pathname !== "/dashboard" && pathname.startsWith(item.href));
        
        return (
          <Link
            key={item.key}
            href={item.href}
            className={cn(
              "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 group overflow-hidden",
              isActive 
                ? "text-primary font-semibold" 
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
            )}
          >
            {isActive && (
              <motion.div
                layoutId="sidebar-active-bg"
                className="absolute inset-0 bg-primary/10 dark:bg-primary/20 rounded-xl"
                initial={false}
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
              />
            )}
            
            <div className="relative z-10 flex items-center gap-3">
              <item.icon className={cn(
                "h-4 w-4 transition-transform duration-200", 
                isActive ? "scale-110" : "group-hover:scale-110"
              )} />
              {t(item.key as any)}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
