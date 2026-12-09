import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    throw redirect({ to: data.session ? "/akis" : "/auth", replace: true });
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
