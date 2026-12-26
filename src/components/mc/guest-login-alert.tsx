import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export function GuestLoginAlert({ onLogin }: { onLogin: () => Promise<void> }) {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function login() {
    setPending(true);
    setError(false);
    try { await onLogin(); }
    catch { setError(true); setPending(false); }
  }
  function cancel() { void navigate({ to: "/akis", search: { tab: "all", game: "" }, replace: true }); }
  return (
    <div className="min-h-dvh bg-background">
      <AlertDialog open onOpenChange={(open) => { if (!open && !pending) cancel(); }}>
        <AlertDialogContent onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }}>
          <AlertDialogTitle className="sr-only">Giriş gerekli</AlertDialogTitle>
          <AlertDialogDescription className="text-base leading-relaxed text-dialog-ink">Bu özelliği kullanmak için lütfen giriş yap.</AlertDialogDescription>
          {error ? <p role="alert" className="text-sm text-dialog-muted">Giriş ekranı açılamadı. Lütfen tekrar dene.</p> : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>İptal</AlertDialogCancel>
            <AlertDialogAction asChild><Button variant="ghost" disabled={pending} onClick={(event) => { event.preventDefault(); void login(); }}>Giriş yap</Button></AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}