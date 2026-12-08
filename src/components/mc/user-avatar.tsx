import { useQuery } from "@tanstack/react-query";

import { mediaUrlQuery } from "@/lib/data";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Resolves a stored image reference: external https URLs pass through, uploads get a signed link. */
export function useMediaUrl(ref: string | null | undefined): string | null {
  const isExternal = Boolean(ref && /^https?:\/\//.test(ref));
  const isPath = Boolean(ref) && !isExternal;
  const { data } = useQuery({ ...mediaUrlQuery(ref ?? ""), enabled: isPath });
  if (!ref) return null;
  return isExternal ? ref : (data ?? null);
}

type AvatarPerson = { display_name: string; username: string; avatar_url: string | null };

export function UserAvatar({ person, className }: { person: AvatarPerson; className?: string }) {
  const url = useMediaUrl(person.avatar_url);
  const label = person.display_name || person.username;
  return (
    <span
      className={cn(
        "relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ember-gradient font-display text-sm font-bold text-primary-foreground ring-2 ring-background",
        className,
      )}
    >
      {url ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials(label)}</span>
      )}
    </span>
  );
}

export function MediaImage({ path, alt, className }: { path: string; alt: string; className?: string }) {
  const url = useMediaUrl(path);
  if (!url) return <div className={cn("animate-pulse bg-muted", className)} aria-hidden="true" />;
  return <img src={url} alt={alt} loading="lazy" className={className} />;
}
