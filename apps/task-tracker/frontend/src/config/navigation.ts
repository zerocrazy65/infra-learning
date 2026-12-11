import { ListChecks, type LucideIcon } from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: number | string;
}

export interface NavGroup {
  id: string;
  label?: string;
  items: NavItem[];
}

export const WORKSPACE_NAV_GROUPS: NavGroup[] = [
  {
    id: "workspace",
    items: [
      {
        id: "tasks",
        label: "My Tasks",
        to: "/",
        icon: ListChecks,
      },
    ],
  },
];
