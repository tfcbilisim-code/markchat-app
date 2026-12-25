import { cn } from "@/lib/utils";

/** Placeholders stay exactly as long as the real request takes: no minimum time, no delay. */
function Bone({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-md", className)} />;
}

function PostBone() {
  return (
    <div className="-mx-4 bg-card shadow-feed sm:mx-0 sm:rounded-lg">
      <div className="flex items-center gap-3 px-4 py-3">
        <Bone className="size-11 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <Bone className="h-3.5 w-32" />
          <Bone className="h-3 w-40" />
        </div>
        <Bone className="h-8 w-20 rounded-full" />
      </div>
      <Bone className="aspect-[4/3] w-full rounded-none" />
      <div className="flex items-center gap-3 px-4 py-3">
        <Bone className="h-9 flex-1 rounded-full" />
        <Bone className="size-9 rounded-full" />
        <Bone className="size-9 rounded-full" />
      </div>
    </div>
  );
}

/** Stands in for a list of posts (home feed, profile posts, game posts). */
export function FeedSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Yükleniyor" data-testid="feed-skeleton">
      {Array.from({ length: rows }, (_, i) => <PostBone key={i} />)}
    </div>
  );
}

/** Stands in for the strip of square tiles above the home feed. */
export function TileStripSkeleton({ tiles = 4 }: { tiles?: number }) {
  return (
    <>
      {Array.from({ length: tiles }, (_, i) => (
        <span key={i} className="flex w-28 shrink-0 flex-col items-center gap-2" aria-hidden="true">
          <Bone className="aspect-square w-full rounded-lg" />
          <Bone className="h-2.5 w-14" />
        </span>
      ))}
    </>
  );
}

/** Stands in for a profile: cover, round photo, name, stats bar, two buttons, tabs. */
export function ProfileSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl pb-10" aria-busy="true" aria-label="Yükleniyor" data-testid="profile-skeleton">
      <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 pb-5 pt-20">
        <Bone className="size-28 rounded-full" />
        <Bone className="mt-10 h-6 w-40" />
        <div className="mt-8 w-full rounded-xl border border-border p-3">
          <div className="grid grid-cols-4 gap-3 pt-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <Bone className="h-5 w-10" />
                <Bone className="h-2.5 w-14" />
              </div>
            ))}
          </div>
          <Bone className="mt-4 h-3 w-24" />
        </div>
        <div className="mt-4 grid w-full grid-cols-2 gap-3">
          <Bone className="h-12 rounded-xl" />
          <Bone className="h-12 rounded-xl" />
        </div>
      </div>
      <div className="flex gap-6 border-b border-border px-4 py-3.5">
        <Bone className="h-4 w-20" />
        <Bone className="h-4 w-24" />
      </div>
      <div className="space-y-3 px-4 pt-5">
        <Bone className="h-3 w-full" />
        <Bone className="h-3 w-4/5" />
        <Bone className="h-3 w-2/3" />
      </div>
    </div>
  );
}

/** Stands in for a list of chats: round picture, name, last message, time. */
export function ChatListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Yükleniyor" data-testid="chat-skeleton">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-1 py-3.5">
          <Bone className="size-12 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Bone className="h-3.5 w-1/3" />
            <Bone className="h-3 w-2/3" />
          </div>
          <Bone className="h-3 w-8" />
        </div>
      ))}
    </div>
  );
}
