import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="panel relative overflow-hidden px-6 py-12 text-center">
      <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto size-56 rounded-full bg-primary/20 blur-3xl" />
      <div className="relative mx-auto flex size-14 items-center justify-center rounded-2xl bg-ember-gradient text-primary-foreground shadow-glow">
        <Icon className="size-7" />
      </div>
      <h2 className="relative mt-5 text-xl font-bold">{title}</h2>
      <p className="relative mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{text}</p>
      {children ? <div className="relative mt-6 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Yükleniyor">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="panel p-5">
          <div className="flex items-center gap-3">
            <div className="size-10 animate-pulse rounded-full bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/5 animate-pulse rounded bg-muted" />
            </div>
          </div>
          <div className="mt-4 h-3 w-full animate-pulse rounded bg-muted" />
          <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="panel px-6 py-10 text-center">
      <p className="font-semibold">Bir şeyler ters gitti</p>
      <p className="mt-1 text-sm text-muted-foreground">İçerik yüklenemedi. Tekrar dener misin?</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        Tekrar dene
      </button>
    </div>
  );
}
