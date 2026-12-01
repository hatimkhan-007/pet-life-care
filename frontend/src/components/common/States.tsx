import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
export const Loading = ({ label = "Loading…" }: { label?: string }) => <div role="status" className="flex items-center justify-center gap-2 py-12 text-muted-foreground"><Loader2 className="size-5 animate-spin" />{label}</div>;
export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-3 py-12 text-center">
    <AlertTriangle className="size-8 text-destructive" /><p className="text-sm">{message}</p>{onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}
  </div>
);
export const Empty = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground"><Inbox className="size-8" /><p className="font-medium text-primary">{title}</p>{hint && <p className="text-sm">{hint}</p>}</div>
);
