import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { PostCard } from "@/components/mc/post-card";
import { RouteError } from "@/components/mc/route-error";
import { useMe } from "@/components/mc/use-me";
import { Button } from "@/components/ui/button";
import { meQuery, postQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/gonderi/$postId")({
  loader: async ({ context, params }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    const post = await context.queryClient.ensureQueryData(postQuery(me.id, params.postId));
    if (!post) throw notFound();
  },
  head: () => pageHead("Gönderi", "MarkChat'te paylaşılan bir gönderi."),
  component: PostPage,
  errorComponent: RouteError,
  notFoundComponent: PostMissing,
});

function BackHeader() {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto grid h-14 max-w-3xl grid-cols-[1fr_auto_1fr] items-center px-2">
        <Button variant="ghost" size="icon" aria-label="Geri" className="size-11 [&_svg]:size-6" onClick={() => router.history.back()}>
          <ArrowLeft />
        </Button>
        <h1 className="text-lg font-bold">Gönderi</h1>
        <span />
      </div>
    </header>
  );
}

function PostMissing() {
  return (
    <>
      <BackHeader />
      <div className="mx-auto max-w-3xl px-6 py-16 text-center">
        <p className="text-lg font-bold">Bu gönderi artık yok</p>
        <p className="mt-2 text-sm text-muted-foreground">Silinmiş olabilir.</p>
        <Button asChild className="mt-6 rounded-full"><Link to="/akis" search={{ tab: "all", game: "" }}>Akışa dön</Link></Button>
      </div>
    </>
  );
}

function PostPage() {
  const me = useMe();
  const { postId } = Route.useParams();
  const navigate = Route.useNavigate();
  const { data: post } = useSuspenseQuery(postQuery(me.id, postId));
  if (!post) return <PostMissing />;
  return (
    <>
      <BackHeader />
      <main className="mx-auto max-w-3xl pb-[env(safe-area-inset-bottom)]">
        <PostCard post={post} expanded onDeleted={() => void navigate({ to: "/akis", search: { tab: "all", game: "" }, replace: true })} />
      </main>
    </>
  );
}
