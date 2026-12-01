import { MessageCircle } from "lucide-react";
import { useSite } from "@/hooks/useSite";
/** Floating Click-to-Chat button. Rendered only when the admin has configured a WhatsApp number. */
export function WhatsAppButton() {
  const { data } = useSite();
  if (!data?.whatsapp) return null;
  return (
    <a href={data.whatsapp.link} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#1f8f4e] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#177a41]">
      <MessageCircle className="size-5" /><span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
