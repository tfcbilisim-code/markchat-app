import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { isGuestMode } from "@/lib/guest-access";

// A password link that lands on the home address still has to reach the new-password page.
const recoveryLink = typeof window !== "undefined" && window.location.hash.includes("type=recovery");

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    if (isGuestMode() && !recoveryLink) throw redirect({ to: "/akis", replace: true });
    const { data } = await supabase.auth.getSession();
    if (recoveryLink && data.session) throw redirect({ to: "/sifre-yenile", replace: true });
    throw redirect({ to: data.session || isGuestMode() ? "/akis" : "/auth", replace: true });
  },
  head: () => ({ meta: [
    { title: "MarkChat — Oyuncu akışı" },
    { name: "description", content: "MarkChat hesabına giriş yap ve oyuncu akışına katıl." },
    { property: "og:title", content: "MarkChat — Oyuncu akışı" },
    { property: "og:description", content: "Oyuncularla paylaş, takım bul ve sohbet et." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => null,
});
