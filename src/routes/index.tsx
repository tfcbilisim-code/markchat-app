import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { Showroom } from "@/components/mc/showroom";
import { supabase } from "@/integrations/supabase/client";
import { isGuestMode } from "@/lib/guest-access";
import { finishShowroom, shouldShowShowroom } from "@/lib/showroom";

// A password link that lands on the home address still has to reach the new-password page.
const recoveryLink = typeof window !== "undefined" && window.location.hash.includes("type=recovery");

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    // Browser visitors first see the showroom; the installed app goes straight in.
    if (!recoveryLink && shouldShowShowroom()) return;
    if (isGuestMode() && !recoveryLink) throw redirect({ to: "/akis", replace: true });
    const { data } = await supabase.auth.getSession();
    if (recoveryLink && data.session) throw redirect({ to: "/sifre-yenile", replace: true });
    throw redirect({ to: data.session || isGuestMode() ? "/akis" : "/auth", replace: true });
  },
  head: () => ({ meta: [
    { title: "MarkChat — Oyuncuların sosyal ağı" },
    { name: "description", content: "MarkChat hesabına giriş yap ve oyuncu akışına katıl." },
    { property: "og:title", content: "MarkChat — Oyuncuların sosyal ağı" },
    { property: "og:description", content: "Oyuncularla paylaş, takım bul ve sohbet et." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ShowroomPage,
});

function ShowroomPage() {
  const navigate = useNavigate();
  async function enterWeb() {
    finishShowroom();
    const { data } = await supabase.auth.getSession();
    await navigate({ to: data.session || isGuestMode() ? "/akis" : "/auth", replace: true });
  }
  return <Showroom onContinue={() => void enterWeb()} />;
}
