import { createFileRoute, redirect } from "@tanstack/react-router";

// Shared Minecraft worlds and mods are posts; this address opens their feed tab.
export const Route = createFileRoute("/_authenticated/minecraft")({
  beforeLoad: () => {
    throw redirect({ to: "/akis", search: { tab: "minecraft", game: "" }, replace: true });
  },
});
