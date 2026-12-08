import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center px-4 ambient-bg">
      <div className="panel max-w-md p-8 text-center">
        <h1 className="text-2xl font-bold">Sayfa yüklenemedi</h1>
        <p className="mt-2 text-sm text-muted-foreground">Bağlantını kontrol edip tekrar dene.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              void router.invalidate();
              reset();
            }}
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Tekrar dene
          </button>
          <Link to="/" className="rounded-full border border-border px-4 py-2 text-sm font-semibold">
            Ana sayfa
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="panel mx-auto mt-10 max-w-md p-8 text-center">
      <h1 className="text-2xl font-bold">Burada bir şey yok</h1>
      <p className="mt-2 text-sm text-muted-foreground">Aradığın sayfa bulunamadı.</p>
      <Link
        to="/akis"
        className="mt-6 inline-flex rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        Akışa dön
      </Link>
    </div>
  );
}
