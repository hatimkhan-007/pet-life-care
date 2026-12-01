import { Link } from "react-router-dom";
import { Seo } from "@/components/common/Seo";
import { buttonVariants } from "@/components/ui/button";
export default function NotFound() {
  return (<div className="mx-auto max-w-md px-4 py-24 text-center"><Seo title="Page not found — Pet Life Care" noindex /><h1 className="text-5xl font-bold">404</h1><p className="mt-3 text-muted-foreground">We couldn't find that page.</p><Link to="/" className={buttonVariants({ className: "mt-6" })}>Back to home</Link></div>);
}
