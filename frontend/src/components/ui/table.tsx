import { cn } from "@/lib/utils";
export const TableWrap = ({ children }: { children: React.ReactNode }) => <div className="overflow-x-auto rounded-lg border border-border bg-white">{children}</div>;
export const Table = ({ className, ...p }: React.TableHTMLAttributes<HTMLTableElement>) => <table className={cn("w-full text-left text-sm", className)} {...p} />;
export const Th = ({ className, ...p }: React.ThHTMLAttributes<HTMLTableCellElement>) => <th className={cn("whitespace-nowrap border-b border-border bg-muted/60 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground", className)} {...p} />;
export const Td = ({ className, ...p }: React.TdHTMLAttributes<HTMLTableCellElement>) => <td className={cn("border-b border-border/70 px-4 py-3 align-top", className)} {...p} />;
