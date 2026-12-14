import { Home, Users, Calendar, BarChart2, Settings, ClipboardCheck, School } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  icon: LucideIcon;
  label: string;
  /** Shown in the phone bottom bar; the rest are on the desktop sidebar only. */
  mobile: boolean;
}

export const navItems: NavItem[] = [
  { href: "/", icon: Home, label: "Trang chủ", mobile: true },
  { href: "/attendance", icon: ClipboardCheck, label: "Điểm danh", mobile: true },
  { href: "/calendar", icon: Calendar, label: "Lịch dạy", mobile: true },
  { href: "/classes", icon: School, label: "Lớp học", mobile: true },
  { href: "/students", icon: Users, label: "Học sinh", mobile: true },
  { href: "/report", icon: BarChart2, label: "Báo cáo", mobile: false },
  { href: "/settings", icon: Settings, label: "Cài đặt", mobile: true },
];

export const mobileNavItems = navItems.filter((i) => i.mobile);
