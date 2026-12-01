import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const badge = cva("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", {
  variants: { tone: { neutral: "bg-muted text-primary", green: "bg-sage text-primary-deep", amber: "bg-[#f6e7c8] text-[#7a5410]", red: "bg-[#f4d9d4] text-destructive", blue: "bg-[#dbe8f3] text-[#27506e]" } },
  defaultVariants: { tone: "neutral" },
});
export const Badge = ({ tone, className, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badge>) => <span className={cn(badge({ tone }), className)} {...p} />;
export const STATUS_TONE: Record<string, "neutral" | "green" | "amber" | "red" | "blue"> = { PENDING: "amber", CONFIRMED: "green", COMPLETED: "blue", CANCELLED: "red", REJECTED: "red", NO_SHOW: "red", APPROVED: "green", NEW: "amber", READ: "neutral", ARCHIVED: "neutral", PUBLISHED: "green", DRAFT: "neutral" };
