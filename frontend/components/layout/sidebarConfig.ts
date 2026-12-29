
import type { ComponentType } from "react";

import {
  FiHome,
  FiCreditCard,
  FiDollarSign,
  FiCalendar,
  FiTarget,
  FiTool,
  FiActivity,
  FiBookOpen,
  FiUsers,
  FiUser,
  FiUserCheck,
} from "react-icons/fi";

// Common navigation item type
export interface SidebarLink {
  name: string;
  href: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}

// Separate navigation for each user role
export const sidebarConfig: Record<string, SidebarLink[]> = {
  admin: [
    { name: "Overview", href: "/dashboard", icon: FiHome },
    { name: "Trainers", href: "/trainers", icon: FiUsers },
    {
      name: "Trainer Assignments",
      href: "/admin/trainer-assignments",
      icon: FiUserCheck,
    },
    { name: "Memberships", href: "/memberships", icon: FiCreditCard },
    { name: "Payments", href: "/payments", icon: FiDollarSign },
    { name: "Bookings", href: "/booking", icon: FiCalendar },
    { name: "Equipment", href: "/equipment", icon: FiTool },
  ],

  trainer: [
    { name: "Overview", href: "/trainer", icon: FiHome },
    { name: "Nutrition", href: "/trainer/nutrition", icon: FiTarget },
  ],

  member: [
    { name: "My Dashboard", href: "/member-booking", icon: FiHome },
    {
      name: "Browse Classes",
      href: "/member-booking#classes",
      icon: FiCalendar,
    },
    {
      name: "My Bookings",
      href: "/member-booking#my-bookings",
      icon: FiBookOpen,
    },
    { name: "My Nutrition", href: "/member-nutrition", icon: FiActivity },
    {
      name: "My Profile",
      href: "/member-booking#profile",
      icon: FiUser,
    },
  ],
};
