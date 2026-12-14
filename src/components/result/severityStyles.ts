import { CircleX, Info, TriangleAlert } from "lucide-react";
import type { IssueSeverity } from "@/core/marc/types";

export const SEVERITY_ICONS: Record<IssueSeverity, typeof Info> = {
  error: CircleX,
  warning: TriangleAlert,
  info: Info,
};

export const SEVERITY_COLORS: Record<IssueSeverity, string> = {
  error: "text-grp-6",
  warning: "text-grp-7",
  info: "text-accent",
};
