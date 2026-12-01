"use client";

import * as React from "react";
import {
  Home01Icon,
  BriefcaseBusinessIcon,
  UsersRoundIcon,
  Settings02Icon,
  Layout03Icon,
  Quiz03Icon,
  TelegramIcon,
  CoPresentIcon,
} from "@hugeicons/core-free-icons";

import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { NavMain } from "@/components/layout/nav-main";
import { Sidebar, SidebarContent, useSidebar } from "@/components/ui/sidebar";
import { useRole } from "@/hooks/use-role";

const navMainData = [
  {
    title: "Overview",
    url: "/",
    icon: Home01Icon,
  },
  {
    title: "Manage Jobs",
    url: "/jobs",
    icon: BriefcaseBusinessIcon,
  },
  {
    title: "Candidates",
    url: "/candidates",
    icon: UsersRoundIcon,
  },
  {
    title: "Hiring Board",
    url: "/hiring-board",
    icon: Layout03Icon,
  },
  {
    title: "Interviews",
    url: "/interviews",
    icon: CoPresentIcon,
  },
  {
    title: "Assessments",
    url: "/assessments",
    icon: Quiz03Icon,
  },
  {
    title: "Manage Offers",
    url: "/offers",
    icon: TelegramIcon,
  },
  {
    title: "Templates",
    url: "/templates",
    icon: Layout03Icon,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings02Icon,
    items: [
      {
        title: "General",
        url: "/settings/general",
      },
      {
        title: "Profile",
        url: "/settings/profile",
      },
      {
        title: "Careers Page",
        url: "/settings/careers-page",
      },
      {
        title: "User Management",
        url: "/settings/user-management",
      },
      {
        title: "AI APIs",
        url: "/settings/ai-apis",
      },
      {
        title: "Integrations",
        url: "/settings/integrations",
      },
    ],
  },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const { open, toggleSidebar } = useSidebar();
  const { isSuperAdmin, isManager } = useRole();

  const items = navMainData
    .filter((item) => {
      if (item.url === "/offers" || item.url === "/hiring-board") return isManager;
      return true;
    })
    .map((item) => {
      if (item.items) {
        return {
          ...item,
          items: item.items.filter((sub) => {
            if (sub.url === "/settings/user-management" || sub.url === "/settings/ai-apis") return isSuperAdmin;
            if (sub.url === "/settings/careers-page") return isManager;
            return true;
          }),
        };
      }
      return item;
    })
    .map((item) => ({
      ...item,
      isActive:
        item.url === "/"
          ? pathname === "/"
          : pathname === item.url || pathname.startsWith(item.url + "/"),
    }));

  return (
    <>
    <button
      type="button"
      aria-label={open ? "Collapse menu" : "Expand menu"}
      aria-expanded={open}
      onClick={toggleSidebar}
      className="fixed top-[calc(var(--header-height)+0.75rem)] z-20 hidden size-6 -translate-x-1/2 items-center justify-center rounded-full border border-sidebar-border bg-sidebar text-sidebar-foreground shadow-sm transition-[left] duration-200 hover:bg-sidebar-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring md:flex"
      style={{ left: open ? "var(--sidebar-width)" : "0.75rem" }}
    >
      {open ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
    </button>
    <Sidebar
      className="top-(--header-height) h-[calc(100svh-var(--header-height))]!"
      {...props}
    >
      <SidebarContent className="pt-4">
        <NavMain items={items} />
      </SidebarContent>
    </Sidebar>
    </>
  );
}
