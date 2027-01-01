import type * as React from "react";
import { useQuery } from "@tanstack/react-query";

import locked from "@/assets/moderation/locked.png.asset.json";
import temp from "@/assets/moderation/temp.png.asset.json";
import { banStatesQuery, mediaUrlQuery } from "@/lib/data";
import { playerAvatarUrl } from "@/lib/player-avatars";
import { profileBackgroundUrl } from "@/lib/profile-backgrounds";
import { decorationById } from "@/lib/decorations";
import { frameById } from "@/lib/frames";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Resolves a stored image reference: external https URLs pass through, uploads get a signed link. */
export function useMediaUrl(ref: string | null | undefined): string | null {
  const preset = playerAvatarUrl(ref) ?? profileBackgroundUrl(ref);
  const isExternal = Boolean(ref && /^https?:\/\//.test(ref));
  const isPath = Boolean(ref) && !isExternal && !ref?.startsWith("preset:");
  const { data } = useQuery({ ...mediaUrlQuery(ref ?? ""), enabled: isPath });
  if (!ref) return null;
  return preset ?? (isExternal ? ref : (data ?? null));
}

type AvatarPerson = {
  /** With an id, a banned account shows the TEMP or LOCKED picture instead of its own. */
  id?: string;
  display_name: string;
  username: string;
  avatar_url: string | null;
  avatar_frame?: number | null;
  /** Worn decoration; drawn small at the photo's top-right corner, above the frame when one is worn. */
  profile_decoration?: number | null;
};

export function UserAvatar({ person, className }: { person: AvatarPerson; className?: string }) {
  const url = useMediaUrl(person.avatar_url);
  const label = person.username;
  const frame = frameById(person.avatar_frame);
  const decoration = decorationById(person.profile_decoration);
  const bans = useQuery({ ...banStatesQuery, enabled: Boolean(person.id) });
  const ban = person.id ? bans.data?.get(person.id) : undefined;
  if (ban) {
    return (
      <span data-testid="banned-avatar" data-ban={ban} className={cn("relative inline-flex size-10 shrink-0 overflow-hidden rounded-full ring-2 ring-background", className)}>
        <img src={(ban === "temp" ? temp : locked).url} alt={ban === "temp" ? "Geçici banlı hesap" : "Kalıcı banlı hesap"} className="size-full object-cover" />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "relative inline-flex size-10 shrink-0 rounded-full font-display text-sm font-bold text-primary-foreground ring-2 ring-background",
        className,
      )}
    >
      <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full bg-ember-gradient">
        {url ? (
          <img src={url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="size-full object-cover" />
        ) : (
          <span aria-hidden="true">{initials(label)}</span>
        )}
      </span>
      {frame ? (
        <FrameShine
          url={frame.url}
          className="absolute"
          style={{
            width: `${frame.scale * 100}%`,
            height: `${frame.scale * 100}%`,
            left: `${50 - frame.cx * frame.scale * 100}%`,
            top: `${50 - frame.cy * frame.scale * 100}%`,
          }}
        />
      ) : null}
      {decoration ? (
        <FrameShine
          url={decoration.url}
          testId="avatar-decoration"
          className="absolute z-10"
          style={frame ? { width: "62%", height: "62%", right: "-26%", top: "-34%" } : { width: "52%", height: "52%", right: "-16%", top: "-16%" }}
        />
      ) : null}
    </span>
  );
}

/**
 * A market item picture with the winter animation: a frosty light sweeps around it every few seconds
 * and a few snowflakes drift past. The sweep is masked by the picture itself, so it only lights the artwork.
 * Used for frames, decorations, badges and bubble previews.
 */
export function FrameShine({ url, className, style, label, testId, flakes = true }: { url: string; className?: string; style?: React.CSSProperties; label?: string; testId?: string; flakes?: boolean }) {
  const mask = `url("${url}")`;
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      title={label}
      data-testid={testId}
      className={cn("frame-anim pointer-events-none select-none", className)}
      style={style}
    >
      <img src={url} alt="" decoding="async" className="absolute inset-0 size-full max-w-none object-contain" />
      <span className="frame-shine-mask absolute inset-0" style={{ WebkitMaskImage: mask, maskImage: mask }}>
        <span className="frame-shine absolute -inset-1/4" />
      </span>
      {flakes ? (
        <>
          <span className="frame-flake" style={{ left: "22%", animationDelay: "-0.3s" }} />
          <span className="frame-flake" style={{ left: "58%", animationDelay: "-1.2s" }} />
          <span className="frame-flake" style={{ left: "80%", animationDelay: "-2s" }} />
        </>
      ) : null}
    </span>
  );
}

/** A market item picture (badge, decoration, frame or bubble art) drawn with the winter animation. */
export function ItemArt({ url, className }: { url: string; className?: string }) {
  return <FrameShine url={url} className={cn("relative", className)} />;
}

export function MediaImage({ path, alt, className }: { path: string; alt: string; className?: string }) {
  const url = useMediaUrl(path);
  if (!url) return <div className={cn("animate-pulse bg-muted", className)} aria-hidden="true" />;
  return <img src={url} alt={alt} loading="lazy" decoding="async" className={className} />;
}
