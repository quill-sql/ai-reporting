import {
  ClipboardListIcon,
  LayoutDashboardIcon,
  MessageCircleIcon,
  MousePointerClickIcon,
} from "lucide-react";

export const NAV_ITEMS = [
  {
    title: "Reporting",
    url: "/reporting",
    icon: ClipboardListIcon,
  },
  {
    title: "Chat",
    url: "/chat",
    icon: MessageCircleIcon,
  },
  {
    title: "Drilldowns",
    url: "/drilldowns",
    icon: MousePointerClickIcon,
  },
  {
    title: "Custom Reports",
    url: "/custom-reports",
    icon: LayoutDashboardIcon,
  },
] as const;
