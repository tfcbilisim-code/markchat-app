import { queryOptions } from "@tanstack/react-query";
import { normalizeLocale, type Locale } from "./i18n";
import { alertedPosts } from "./notifications";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

import { normalizeDisplay, type DisplaySettings } from "./display";
import { isGuestMode } from "./guest-access";
import type { Reaction, ReactionRow, ReactionScope } from "./reactions";

export type Profile = Tables<"profiles">;
export type Author = Pick<Profile, "id" | "username" | "display_name" | "avatar_url" | "avatar_frame">;

/** Local-only placeholder for visitors browsing without an account; never written to the database. */
export const GUEST_PROFILE: Profile = {
  id: "",
  username: "",
  display_name: "",
  bio: "",
  avatar_url: null,
  cover_url: null,
  about_background_url: null,
  avatar_frame: null,
  profile_decoration: null,
  chat_bubble: null,
  profile_badge: null,
  profile_pet: null,
  best_friend_id: null,
  platform: null,
  favorite_games: [],
  devices: [],
  social_links: [],
  last_seen_at: null,
  created_at: "",
  onboarded: true,
  is_guest: true,
};

const AUTHOR = "id, username, display_name, avatar_url, avatar_frame";

/** Every message query embeds its reactions under this name. */
const REACTED = "message_reactions(emoji, user_id)";
type Reacted = { message_reactions: ReactionRow[] };
const REACTION_COLUMN = { dm: "dm_id", community: "community_message_id", room: "room_message_id", game: "game_message_id" } as const satisfies Record<ReactionScope, string>;

/** Adds or takes back the signed-in player's reaction on a message. */
export async function toggleReaction(scope: ReactionScope, messageId: string, meId: string, emoji: Reaction, on: boolean): Promise<void> {
  const column = REACTION_COLUMN[scope];
  const target = { dm_id: scope === "dm" ? messageId : null, community_message_id: scope === "community" ? messageId : null, room_message_id: scope === "room" ? messageId : null, game_message_id: scope === "game" ? messageId : null };
  const { error } = on
    ? await supabase.from("message_reactions").insert({ user_id: meId, emoji, ...target })
    : await supabase.from("message_reactions").delete().eq("user_id", meId).eq("emoji", emoji).eq(column, messageId);
  fail(error);
}

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

/* ---------- Current user ---------- */

export async function signInWithEmail(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email: email.trim(), password });
}

/** The database re-checks the username and the avatar choice when it creates the profile. */
export async function signUpWithEmail(email: string, password: string, origin: string, profile: { username: string; avatar: string }) {
  return supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { emailRedirectTo: origin, data: profile },
  });
}

/** Sends a link that opens the new-password page; works for accounts that never had a password too. */
export async function requestPasswordReset(email: string, origin: string) {
  return supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${origin}/sifre-yenile` });
}

export async function usernameAvailable(username: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("username_available", { _username: username });
  fail(error);
  return data === true;
}

async function fetchMe(): Promise<Profile> {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    if (isGuestMode()) return GUEST_PROFILE;
    throw new Error("Oturum bulunamadı");
  }
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) {
    if (isGuestMode()) return GUEST_PROFILE;
    throw new Error("Oturum bulunamadı");
  }
  const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  fail(error);
  if (data) return data;
  const { data: created, error: insertError } = await supabase
    .from("profiles")
    .insert({ id: user.id, username: `oyuncu_${user.id.replace(/-/g, "").slice(0, 10)}` })
    .select("*")
    .single();
  fail(insertError);
  if (!created) throw new Error("Profil oluşturulamadı");
  return created;
}

export const meQuery = queryOptions({ queryKey: ["me"], queryFn: fetchMe, staleTime: 5 * 60_000 });

export async function updateProfile(
  id: string,
  patch: Partial<
    Pick<
      Profile,
      "username" | "display_name" | "bio" | "avatar_url" | "platform" | "favorite_games" | "cover_url" | "about_background_url" | "avatar_frame" | "profile_decoration" | "chat_bubble" | "profile_badge" | "devices" | "social_links"
    >
  >,
): Promise<void> {
  const { error } = await supabase.from("profiles").update({ ...patch, onboarded: true }).eq("id", id);
  if (error?.code === "23505") throw new Error("Bu kullanıcı adı alınmış");
  fail(error);
}

/** XP is computed in the database from real activity; see src/lib/levels.ts for the level rules. */
export const xpQuery = (profileId: string) =>
  queryOptions({
    queryKey: ["xp", profileId],
    queryFn: async (): Promise<number> => {
      if (!profileId) return 0;
      const { data, error } = await supabase.rpc("profile_xp", { _id: profileId });
      fail(error);
      return data ?? 0;
    },
    staleTime: 30_000,
  });

/* ---------- Jetons and frames ---------- */

export type Wallet = { balance: number; ownedFrames: number[]; ownedDecorations?: number[]; ownedBubbles?: number[]; ownedBadges?: number[] };

export const walletQuery = (meId: string) =>
  queryOptions({
    queryKey: ["wallet", meId],
    queryFn: async (): Promise<Wallet> => {
      if (!meId) return { balance: 0, ownedFrames: [], ownedDecorations: [], ownedBubbles: [], ownedBadges: [] };
      const [balance, owned, items, decorations] = await Promise.all([
        supabase.rpc("jeton_balance"),
        supabase.from("frame_purchases").select("frame").eq("user_id", meId),
        supabase.from("item_purchases").select("kind, item").eq("user_id", meId),
        supabase.from("decoration_purchases").select("decoration").eq("user_id", meId),
      ]);
      fail(balance.error ?? owned.error ?? items.error ?? decorations.error);
      const of = (kind: string) => (items.data ?? []).filter((r) => r.kind === kind).map((r) => r.item);
      return { balance: balance.data ?? 0, ownedFrames: (owned.data ?? []).map((r) => r.frame), ownedDecorations: (decorations.data ?? []).map((r) => r.decoration), ownedBubbles: of("bubble"), ownedBadges: of("badge") };
    },
  });

/** Buys a frame with jetons; the database checks the balance and charges the price. */
export async function buyFrame(frame: number): Promise<number> {
  const { data, error } = await supabase.rpc("buy_frame", { _frame: frame });
  fail(error);
  if (typeof data !== "number") throw new Error("Satın alma sonucu alınamadı; bakiyeni yenileyip kontrol et.");
  return data;
}

/** Buys a chat bubble or a badge with jetons; the database knows the price and charges it. */
export async function buyItem(kind: "bubble" | "badge", item: number): Promise<number> {
  const { data, error } = await supabase.rpc("buy_item", { _kind: kind, _item: item });
  fail(error);
  if (typeof data !== "number") throw new Error("Satın alma sonucu alınamadı; bakiyeni yenileyip kontrol et.");
  return data;
}

export type DailyJetonStatus = {
  lastClaimAt: string | null;
  nextClaimAt: string;
  reward: number;
};

export const dailyJetonQuery = (meId: string) =>
  queryOptions({
    queryKey: ["daily-jeton", meId],
    queryFn: async (): Promise<DailyJetonStatus> => {
      if (!meId) return { lastClaimAt: null, nextClaimAt: new Date().toISOString(), reward: 0 };
      const { data, error } = await supabase.rpc("daily_jeton_status");
      fail(error);
      const row = data?.[0];
      if (!row) throw new Error("Günlük ödül bilgisi alınamadı");
      return { lastClaimAt: row.last_claim_at || null, nextClaimAt: row.next_claim_at, reward: row.reward };
    },
  });

export type DailyJetonClaim = {
  claimed: boolean;
  balance: number;
  nextClaimAt: string;
  reward: number;
};

/** Claims the server-controlled reward; the database rejects claims made before 24 hours have passed. */
export async function claimDailyJetons(): Promise<DailyJetonClaim> {
  const { data, error } = await supabase.rpc("claim_daily_jetons");
  fail(error);
  const row = data?.[0];
  if (!row) throw new Error("Günlük ödül sonucu alınamadı; bakiyeni yenileyip kontrol et.");
  return { claimed: row.claimed, balance: row.balance, nextClaimAt: row.next_claim_at, reward: row.reward };
}

/* ---------- Media ---------- */

export async function uploadImage(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Yalnızca görsel yükleyebilirsin");
  if (file.size > 5 * 1024 * 1024) throw new Error("Görsel en fazla 5 MB olabilir");
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type });
  fail(error);
  return path;
}

/** Uploads a post video (MP4, WebM or MOV, up to 50 MB) to the caller's folder. */
export async function uploadVideo(userId: string, file: File): Promise<string> {
  const { VIDEO_TYPES, videoProblem, videoType } = await import("./video-post");
  const problem = videoProblem(file);
  if (problem) throw new Error(problem);
  const type = videoType(file.type);
  const path = `${userId}/${crypto.randomUUID()}.${VIDEO_TYPES[type] ?? "mp4"}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: type });
  fail(error);
  return path;
}

export const mediaUrlQuery = (path: string) =>
  queryOptions({
    queryKey: ["media", path],
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("media").createSignedUrl(path, 60 * 60);
      fail(error);
      return data?.signedUrl ?? null;
    },
    staleTime: 50 * 60_000,
    gcTime: 55 * 60_000,
  });

/** Uploads a Minecraft world or add-on (up to 50 MB) to the caller's folder. */
export async function uploadMcFile(userId: string, file: File): Promise<{ path: string; name: string; size: number }> {
  const { mcExtension, mcFileProblem } = await import("./mc-files");
  const problem = mcFileProblem(file);
  if (problem) throw new Error(problem);
  const path = `${userId}/${crypto.randomUUID()}.${mcExtension(file.name)}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: "application/octet-stream" });
  fail(error);
  return { path, name: file.name.slice(0, 120), size: file.size };
}

/** A short-lived link that downloads a shared file under its original name. */
export async function fileDownloadUrl(path: string, name: string): Promise<string> {
  const { data, error } = await supabase.storage.from("media").createSignedUrl(path, 10 * 60, { download: name });
  fail(error);
  if (!data?.signedUrl) throw new Error("İndirme bağlantısı oluşturulamadı");
  return data.signedUrl;
}

/* ---------- Posts ---------- */

export type PostView = {
  id: string;
  content: string;
  imagePath: string | null;
  /** Set for video posts; imagePath is then the cover frame. */
  videoPath: string | null;
  game: string | null;
  /** A shared Minecraft world or add-on. */
  file: { path: string; name: string; size: number } | null;
  createdAt: string;
  author: Author;
  likeCount: number;
  likedByMe: boolean;
  commentCount: number;
  kind: PostKind;
  /** Article headline. */
  title: string | null;
  /** Photos after the first one (imagePath). */
  images: string[];
  poll: { options: string[]; counts: number[]; total: number; myChoice: number | null } | null;
};
export type PostKind = "post" | "article" | "poll";

/** communityId narrows to one community's own posts; without it community posts are left out. */
export type PostFilter = { scope: "all" | "following"; game: string; authorId?: string; filesOnly?: boolean; communityId?: string };

async function fetchFollowingIds(meId: string): Promise<string[]> {
  if (!meId) return [];
  const { data, error } = await supabase.from("follows").select("following_id").eq("follower_id", meId);
  fail(error);
  return (data ?? []).map((r) => r.following_id);
}

/** Ids of the players the signed-in player follows; under the "players" key so a follow or unfollow refreshes it. */
export const followingIdsQuery = (meId: string) =>
  queryOptions({ queryKey: ["players", meId, "following-ids"], queryFn: () => fetchFollowingIds(meId), staleTime: 30_000 });

const POST_SELECT = `id, content, image_url, video_url, file_path, file_name, file_size, game, created_at, kind, title, image_urls, poll_options, author:profiles!posts_author_id_fkey(${AUTHOR}), post_likes(user_id), comments(count), post_poll_votes(user_id, choice)` as const;

type PostRow = {
  id: string; content: string; image_url: string | null; video_url: string | null; file_path: string | null; file_name: string | null; file_size: number | null;
  game: string | null; created_at: string; author: Author; post_likes: { user_id: string }[]; comments: { count: number }[];
  kind: string; title: string | null; image_urls: string[]; poll_options: string[]; post_poll_votes: { user_id: string; choice: number }[];
};

/** The one mapping from a post row to what every post view shows. */
function toPostView(row: PostRow, meId: string): PostView {
  return {
    id: row.id,
    content: row.content,
    imagePath: row.image_url,
    videoPath: row.video_url,
    game: row.game,
    file: row.file_path && row.file_name && row.file_size ? { path: row.file_path, name: row.file_name, size: row.file_size } : null,
    createdAt: row.created_at,
    author: row.author,
    likeCount: row.post_likes.length,
    likedByMe: row.post_likes.some((l) => l.user_id === meId),
    commentCount: row.comments[0]?.count ?? 0,
    kind: row.kind === "article" || row.kind === "poll" ? row.kind : "post",
    title: row.title,
    images: row.image_urls,
    poll: row.kind === "poll" ? {
      options: row.poll_options,
      counts: row.poll_options.map((_, index) => row.post_poll_votes.filter((v) => v.choice === index).length),
      total: row.post_poll_votes.length,
      myChoice: row.post_poll_votes.find((v) => v.user_id === meId)?.choice ?? null,
    } : null,
  };
}

async function fetchPosts(meId: string, filter: PostFilter): Promise<PostView[]> {
  let query = supabase
    .from("posts")
    .select(POST_SELECT)
    .order("created_at", { ascending: false })
    .limit(60);
  query = filter.communityId ? query.eq("community_id", filter.communityId) : query.is("community_id", null);
  if (filter.game) query = query.eq("game", filter.game);
  if (filter.authorId) query = query.eq("author_id", filter.authorId);
  if (filter.filesOnly) query = query.not("file_path", "is", null);
  if (filter.scope === "following") {
    if (!meId) return [];
    const ids = await fetchFollowingIds(meId);
    query = query.in("author_id", [...ids, meId]);
  }
  const { data, error } = await query;
  fail(error);
  return (data ?? []).map((row) => toPostView(row, meId));
}

/** One post for the full-screen view; null when it was deleted. */
export const postQuery = (meId: string, id: string) =>
  queryOptions({
    queryKey: ["posts", meId, "one", id],
    queryFn: async (): Promise<PostView | null> => {
      const { data: row, error } = await supabase.from("posts").select(POST_SELECT).eq("id", id).maybeSingle();
      fail(error);
      if (!row) return null;
      return toPostView(row, meId);
    },
  });

export const postsQuery = (meId: string, filter: PostFilter) =>
  queryOptions({
    queryKey: ["posts", meId, filter.scope, filter.game, filter.authorId ?? "", filter.filesOnly ? "files" : "", filter.communityId ?? ""],
    queryFn: () => fetchPosts(meId, filter),
  });

/** Posts that carry a video, newest first, for the swipe viewer. */
export const videoPostsQuery = (meId: string) =>
  queryOptions({
    queryKey: ["posts", meId, "videos"],
    queryFn: async (): Promise<PostView[]> => {
      const { data, error } = await supabase.from("posts").select(POST_SELECT).is("community_id", null).not("video_url", "is", null).order("created_at", { ascending: false }).limit(40);
      fail(error);
      return (data ?? []).map((row) => toPostView(row, meId));
    },
  });

export async function createPost(input: {
  authorId: string;
  content: string;
  imagePath: string | null;
  videoPath?: string | null;
  file?: { path: string; name: string; size: number } | null;
  game: string | null;
  /** Set for a post that belongs to one community and shows only there. */
  communityId?: string;
  kind?: PostKind;
  title?: string;
  /** Photos after the first one; at most three. */
  extraImages?: string[];
  pollOptions?: string[];
}): Promise<void> {
  const { error } = await supabase.from("posts").insert({
    author_id: input.authorId,
    ...(input.communityId ? { community_id: input.communityId } : {}),
    content: input.content,
    image_url: input.imagePath,
    video_url: input.videoPath ?? null,
    game: input.game,
    kind: input.kind ?? "post",
    title: input.kind === "article" ? (input.title ?? "").trim() : null,
    image_urls: input.extraImages ?? [],
    poll_options: input.kind === "poll" ? (input.pollOptions ?? []) : [],
    ...(input.file ? { file_path: input.file.path, file_name: input.file.name, file_size: input.file.size } : {}),
  });
  fail(error);
}

/** Casts, moves or (with null) takes back the caller's vote in a poll. */
export async function votePoll(postId: string, meId: string, choice: number | null): Promise<void> {
  const removed = await supabase.from("post_poll_votes").delete().eq("post_id", postId).eq("user_id", meId);
  fail(removed.error);
  if (choice === null) return;
  const { error } = await supabase.from("post_poll_votes").insert({ post_id: postId, user_id: meId, choice });
  fail(error);
}

export async function deletePost(id: string): Promise<void> {
  const { error } = await supabase.from("posts").delete().eq("id", id);
  fail(error);
}

export async function setLike(postId: string, userId: string, liked: boolean): Promise<void> {
  const { error } = liked
    ? await supabase.from("post_likes").upsert({ post_id: postId, user_id: userId })
    : await supabase.from("post_likes").delete().eq("post_id", postId).eq("user_id", userId);
  fail(error);
}

export type CommentView = { id: string; content: string; createdAt: string; author: Author & { chat_bubble: number | null } };

export const commentsQuery = (postId: string) =>
  queryOptions({
    queryKey: ["comments", postId],
    queryFn: async (): Promise<CommentView[]> => {
      const { data, error } = await supabase
        .from("comments")
        .select(`id, content, created_at, author:profiles!comments_author_id_fkey(${AUTHOR}, chat_bubble)`)
        .eq("post_id", postId)
        .order("created_at", { ascending: true })
        .limit(200);
      fail(error);
      return (data ?? []).map((c) => ({ id: c.id, content: c.content, createdAt: c.created_at, author: c.author }));
    },
  });

export async function addComment(postId: string, authorId: string, content: string): Promise<void> {
  const { error } = await supabase.from("comments").insert({ post_id: postId, author_id: authorId, content });
  fail(error);
}

export async function deleteComment(id: string): Promise<void> {
  const { error } = await supabase.from("comments").delete().eq("id", id);
  fail(error);
}

export const trendingGamesQuery = queryOptions({
  queryKey: ["trending-games"],
  queryFn: async (): Promise<{ game: string; count: number }[]> => {
    const { data, error } = await supabase
      .from("posts")
      .select("game")
      .not("game", "is", null)
      .order("created_at", { ascending: false })
      .limit(300);
    fail(error);
    const counts = new Map<string, number>();
    for (const row of data ?? []) {
      if (row.game) counts.set(row.game, (counts.get(row.game) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([game, count]) => ({ game, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  },
  staleTime: 60_000,
});

/* ---------- Teammate listings ---------- */

export type LfgView = Omit<Tables<"lfg_posts">, "author_id"> & { author: Author };

export const lfgQuery = (game: string) =>
  queryOptions({
    queryKey: ["lfg", game],
    queryFn: async (): Promise<LfgView[]> => {
      let query = supabase
        .from("lfg_posts")
        .select(
          `id, game, title, description, skill_level, platform, play_time, slots, mic_required, is_open, created_at, author:profiles!lfg_posts_author_id_fkey(${AUTHOR})`,
        )
        .order("is_open", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(80);
      if (game) query = query.eq("game", game);
      const { data, error } = await query;
      fail(error);
      return data ?? [];
    },
  });

export type LfgInput = {
  game: string;
  title: string;
  description: string;
  skill_level: string | null;
  platform: string | null;
  play_time: string | null;
  slots: number;
  mic_required: boolean;
};

export async function createLfg(authorId: string, input: LfgInput): Promise<void> {
  const { error } = await supabase.from("lfg_posts").insert({ author_id: authorId, ...input });
  fail(error);
}

export async function setLfgOpen(id: string, isOpen: boolean): Promise<void> {
  const { error } = await supabase.from("lfg_posts").update({ is_open: isOpen }).eq("id", id);
  fail(error);
}

export async function deleteLfg(id: string): Promise<void> {
  const { error } = await supabase.from("lfg_posts").delete().eq("id", id);
  fail(error);
}

/* ---------- Profiles and follows ---------- */

export type ProfilePage = {
  profile: Profile;
  followers: number;
  following: number;
  posts: number;
  followedByMe: boolean;
  followsMe: boolean;
};

export const profilePageQuery = (meId: string, username: string) =>
  queryOptions({
    queryKey: ["profile", meId, username],
    queryFn: async (): Promise<ProfilePage | null> => {
      if (!username) return null;
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .maybeSingle();
      fail(error);
      if (!profile) return null;
      const [followers, following, posts, mine, theirs] = await Promise.all([
        supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", profile.id),
        supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", profile.id),
        supabase.from("posts").select("*", { count: "exact", head: true }).eq("author_id", profile.id),
        meId
          ? supabase.from("follows").select("follower_id").eq("follower_id", meId).eq("following_id", profile.id).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        meId
          ? supabase.from("follows").select("follower_id").eq("follower_id", profile.id).eq("following_id", meId).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);
      fail(followers.error ?? following.error ?? posts.error ?? mine.error ?? theirs.error);
      return {
        profile,
        followers: followers.count ?? 0,
        following: following.count ?? 0,
        posts: posts.count ?? 0,
        followedByMe: Boolean(mine.data),
        followsMe: Boolean(theirs.data),
      };
    },
  });

export const profileByIdQuery = (id: string) =>
  queryOptions({
    queryKey: ["profile-by-id", id],
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
      fail(error);
      return data;
    },
  });

export async function setFollow(meId: string, targetId: string, follow: boolean): Promise<void> {
  const { error } = follow
    ? await supabase.from("follows").upsert({ follower_id: meId, following_id: targetId })
    : await supabase.from("follows").delete().eq("follower_id", meId).eq("following_id", targetId);
  fail(error);
}

export type PlayerView = Profile & { followedByMe: boolean };

export const playersQuery = (meId: string, search: string) =>
  queryOptions({
    queryKey: ["players", meId, search],
    queryFn: async (): Promise<PlayerView[]> => {
      let query = supabase
        .from("profiles")
        .select("*")
        .eq("is_guest", false)
        .order("created_at", { ascending: false })
        .limit(40);
      if (meId) query = query.neq("id", meId);
      const term = search.replace(/[,()%*\\"]/g, " ").trim();
      if (term) query = query.or(`username.ilike.%${term}%,display_name.ilike.%${term}%`);
      const [{ data, error }, followingIds] = await Promise.all([query, fetchFollowingIds(meId)]);
      fail(error);
      const following = new Set(followingIds);
      return (data ?? []).map((p) => ({ ...p, followedByMe: following.has(p.id) }));
    },
  });

/* ---------- Direct messages ---------- */

export type Message = Tables<"messages">;
export type Conversation = { other: Author; last: Message; unread: number };

export const conversationsQuery = (meId: string) =>
  queryOptions({
    queryKey: ["conversations", meId],
    queryFn: async (): Promise<Conversation[]> => {
      if (!meId) return [];
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${meId},recipient_id.eq.${meId}`)
        .order("created_at", { ascending: false })
        .limit(400);
      fail(error);
      const byOther = new Map<string, { last: Message; unread: number }>();
      for (const m of data ?? []) {
        const otherId = m.sender_id === meId ? m.recipient_id : m.sender_id;
        const entry = byOther.get(otherId) ?? { last: m, unread: 0 };
        if (m.recipient_id === meId && !m.read_at) entry.unread += 1;
        byOther.set(otherId, entry);
      }
      if (byOther.size === 0) return [];
      const { data: people, error: peopleError } = await supabase
        .from("profiles")
        .select(AUTHOR)
        .in("id", [...byOther.keys()]);
      fail(peopleError);
      const result: Conversation[] = [];
      for (const other of people ?? []) {
        const entry = byOther.get(other.id);
        if (entry) result.push({ other, ...entry });
      }
      return result.sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
    },
    refetchInterval: 15_000,
  });

export const threadQuery = (meId: string, otherId: string) =>
  queryOptions({
    queryKey: ["thread", meId, otherId],
    queryFn: async (): Promise<(Message & Reacted)[]> => {
      if (!meId || !otherId) return [];
      const { data, error } = await supabase
        .from("messages")
        .select(`*, ${REACTED}`)
        .or(
          `and(sender_id.eq.${meId},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${meId})`,
        )
        .order("created_at", { ascending: false })
        .limit(200);
      fail(error);
      return (data ?? []).reverse();
    },
    refetchInterval: 4_000,
  });

export async function sendMessage(meId: string, otherId: string, content: string, stickerId?: number): Promise<void> {
  const { error } = await supabase
    .from("messages")
    .insert({ sender_id: meId, recipient_id: otherId, content, ...(stickerId ? { sticker_id: stickerId } : {}) });
  fail(error);
}

/** Uploads a photo to the sender's folder and sends it as a message. */
export async function sendPhotoMessage(meId: string, otherId: string, file: File): Promise<void> {
  const path = await uploadImage(meId, file);
  const { error } = await supabase.from("messages").insert({ sender_id: meId, recipient_id: otherId, content: "Fotoğraf", image_path: path });
  fail(error);
}

export async function markThreadRead(meId: string, otherId: string): Promise<void> {
  const { error } = await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", meId)
    .eq("sender_id", otherId)
    .is("read_at", null);
  fail(error);
}

export const unreadCountQuery = (meId: string) =>
  queryOptions({
    queryKey: ["unread", meId],
    queryFn: async (): Promise<number> => {
      if (!meId) return 0;
      const { count, error } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("recipient_id", meId)
        .is("read_at", null);
      fail(error);
      return count ?? 0;
    },
    refetchInterval: 20_000,
  });


/* ---------- Communities, channels ---------- */

export const communitiesQuery = (meId: string, search: string) =>
  queryOptions({
    queryKey: ["communities", meId, search],
    queryFn: async () => {
      let q = supabase.from("communities").select("*").order("created_at", { ascending: false }).limit(100);
      const term = search.replace(/[%_*]/g, "").trim();
      if (term) q = q.ilike("name", `%${term}%`);
      const [rooms, members] = await Promise.all([
        q,
        meId ? supabase.from("community_members").select("community_id").eq("user_id", meId) : Promise.resolve({ data: [], error: null }),
      ]);
      fail(rooms.error ?? members.error);
      const joined = new Set(members.data?.map((r) => r.community_id));
      return (rooms.data ?? []).map((r) => ({ ...r, joined: joined.has(r.id) }));
    },
  });

export type CommunityInput = { name: string; description: string; kind: "group" | "community"; logoPath: string | null; bannerPath: string | null };

/** Creates the community (the database adds its "genel" channel) and joins the owner. */
export async function createCommunity(ownerId: string, input: CommunityInput): Promise<string> {
  const { data, error } = await supabase
    .from("communities")
    .insert({ owner_id: ownerId, name: input.name, description: input.description, kind: input.kind, logo_path: input.logoPath, banner_path: input.bannerPath })
    .select()
    .single();
  fail(error);
  if (!data) throw new Error("Topluluk oluşturulamadı");
  try {
    await joinCommunity(ownerId, data.id, true);
  } catch (e) {
    await supabase.from("communities").delete().eq("id", data.id);
    throw e;
  }
  return data.id;
}

export async function updateCommunity(id: string, patch: { name?: string; description?: string; logo_path?: string | null; banner_path?: string | null }): Promise<void> {
  const { error } = await supabase.from("communities").update(patch).eq("id", id);
  fail(error);
}

export async function joinCommunity(userId: string, id: string, join: boolean): Promise<void> {
  const { error } = join
    ? await supabase.from("community_members").upsert({ user_id: userId, community_id: id })
    : await supabase.from("community_members").delete().eq("user_id", userId).eq("community_id", id);
  fail(error);
}

/** Group owner only: adds players to a private group. */
export async function addGroupMembers(communityId: string, userIds: string[]): Promise<void> {
  if (userIds.length === 0) return;
  const { error } = await supabase.from("community_members").upsert(userIds.map((user_id) => ({ community_id: communityId, user_id })), { onConflict: "community_id,user_id", ignoreDuplicates: true });
  fail(error);
}

/** Group owner only: removes a member from a private group. */
export async function removeGroupMember(communityId: string, userId: string): Promise<void> {
  const { error } = await supabase.from("community_members").delete().eq("community_id", communityId).eq("user_id", userId);
  fail(error);
}

export const communityQuery = (id: string) =>
  queryOptions({
    queryKey: ["community", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("communities").select("*").eq("id", id).maybeSingle();
      fail(error);
      return data;
    },
  });

/** Member and post counts of a community; the database counts them so non-members see the numbers too. */
export const communityStatsQuery = (id: string) =>
  queryOptions({
    queryKey: ["community-stats", id],
    queryFn: async (): Promise<{ members: number; posts: number }> => {
      const { data, error } = await supabase.rpc("community_stats", { _community: id });
      fail(error);
      return data?.[0] ?? { members: 0, posts: 0 };
    },
  });

export type Channel = Tables<"community_channels">;

export const channelsQuery = (communityId: string) =>
  queryOptions({
    queryKey: ["community-channels", communityId],
    queryFn: async (): Promise<Channel[]> => {
      const { data, error } = await supabase.from("community_channels").select("*").eq("community_id", communityId).order("created_at", { ascending: true });
      fail(error);
      return data ?? [];
    },
  });

export async function createChannel(communityId: string, name: string): Promise<string> {
  const { data, error } = await supabase.from("community_channels").insert({ community_id: communityId, name }).select("id").single();
  if (error?.code === "23505") throw new Error("Bu adda bir kanal zaten var");
  fail(error);
  if (!data) throw new Error("Kanal oluşturulamadı");
  return data.id;
}

export async function deleteChannel(id: string): Promise<void> {
  const { error } = await supabase.from("community_channels").delete().eq("id", id);
  fail(error);
}

/** The newest messages of a community, oldest first; channels are no longer shown, so every channel's messages are one chat. */
export const communityMessagesQuery = (communityId: string) =>
  queryOptions({
    queryKey: ["community-messages", communityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_messages")
        .select(`*, author:profiles!community_messages_sender_id_fkey(${AUTHOR}, chat_bubble), ${REACTED}`)
        .eq("community_id", communityId)
        .order("created_at", { ascending: false })
        .limit(200);
      fail(error);
      return (data ?? []).reverse();
    },
    refetchInterval: 4000,
  });

export async function sendCommunityMessage(communityId: string, channelId: string, meId: string, content: string, stickerId?: string): Promise<void> {
  const { error } = await supabase
    .from("community_messages")
    .insert({ community_id: communityId, channel_id: channelId, sender_id: meId, content, ...(stickerId ? { sticker_id: stickerId } : {}) });
  fail(error);
}

export async function deleteCommunityMessage(id: string): Promise<void> {
  const { error } = await supabase.from("community_messages").delete().eq("id", id);
  fail(error);
}

export async function updateChannel(
  id: string,
  patch: { locked?: boolean; write_role_ids?: string[]; background?: string; background_path?: string | null },
): Promise<void> {
  const { error } = await supabase.from("community_channels").update(patch).eq("id", id);
  fail(error);
}

export async function deleteCommunity(id: string): Promise<void> {
  const { error } = await supabase.from("communities").delete().eq("id", id);
  fail(error);
}

/** The background of a one-to-one chat: whichever side set it last, so both see the same one. */
export const chatPreferenceQuery = (meId: string, otherId: string) =>
  queryOptions({
    queryKey: ["chat-preference", meId, otherId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_preferences")
        .select("*")
        .or(`and(user_id.eq.${meId},other_id.eq.${otherId}),and(user_id.eq.${otherId},other_id.eq.${meId})`)
        .order("updated_at", { ascending: false })
        .limit(1);
      fail(error);
      return data?.[0] ?? null;
    },
    refetchInterval: 30_000,
  });
export async function saveChatPreference(meId: string, otherId: string, background: string, imagePath: string | null = null) {
  const { error } = await supabase.from("chat_preferences").upsert({ user_id: meId, other_id: otherId, background, image_path: imagePath, updated_at: new Date().toISOString() });
  fail(error);
}
export type AudioCall=Tables<"audio_calls">;
export const audioCallsQuery=(meId:string,otherId:string)=>queryOptions({queryKey:["audio-calls",meId,otherId],queryFn:async()=>{if(!meId||!otherId)return null;const {data,error}=await supabase.from("audio_calls").select("*").or(`and(caller_id.eq.${meId},recipient_id.eq.${otherId}),and(caller_id.eq.${otherId},recipient_id.eq.${meId})`).in("status",["ringing","accepted"]).gt("created_at",new Date(Date.now()-60*60*1000).toISOString()).order("created_at",{ascending:false}).limit(1);fail(error);return data?.[0]??null;},refetchInterval:2000});
export async function createAudioCall(meId:string,otherId:string,offer:string){const {data,error}=await supabase.from("audio_calls").insert({caller_id:meId,recipient_id:otherId,offer}).select().single();fail(error);if(!data)throw new Error("Arama başlatılamadı");return data;}
export async function updateAudioCall(id:string,status:"accepted"|"ended"|"declined",answer?:string){const {error}=await supabase.from("audio_calls").update({status,...(answer?{answer}:{})}).eq("id",id);fail(error);}

export const levelGiftsQuery=(meId:string)=>queryOptions({queryKey:["level-gifts",meId],queryFn:async()=>{if(!meId)return [];const {data,error}=await supabase.from("level_gift_claims").select("level").eq("user_id",meId);fail(error);return (data??[]).map(r=>r.level);}});
export async function openLevelGift(level:number){const {data,error}=await supabase.rpc("open_level_gift",{_level:level});fail(error);if(typeof data!=="number")throw new Error("Hediye sonucu alınamadı");return data;}

/* ---------- Tournaments and events ---------- */

export type EventKind = "tournament" | "event";
export type EventView = Omit<Tables<"events">, "owner_id"> & { owner: Author; count: number; joined: boolean };
export type EventInput = { title: string; description: string; game: string | null; starts_at: string; max_players: number | null };

export const eventsQuery = (meId: string, kind: EventKind, communityId?: string) =>
  queryOptions({
    queryKey: ["events", kind, meId, communityId ?? ""],
    queryFn: async (): Promise<EventView[]> => {
      const base = supabase
        .from("events")
        .select(`id, kind, title, description, game, starts_at, max_players, created_at, community_id, owner:profiles!events_owner_id_fkey(${AUTHOR}), event_participants(user_id)`)
        .eq("kind", kind)
        .gte("starts_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .order("starts_at", { ascending: true })
        .limit(100);
      // Community events stay inside their community.
      const { data, error } = await (communityId ? base.eq("community_id", communityId) : base.is("community_id", null));
      fail(error);
      return (data ?? []).map(({ event_participants, ...row }) => ({
        ...row,
        count: event_participants.length,
        joined: event_participants.some((p) => p.user_id === meId),
      }));
    },
  });

export async function createEvent(ownerId: string, kind: EventKind, input: EventInput, communityId?: string): Promise<void> {
  const { error } = await supabase.from("events").insert({ owner_id: ownerId, kind, ...input, ...(communityId ? { community_id: communityId } : {}) });
  fail(error);
}

export async function setEventJoined(meId: string, eventId: string, join: boolean): Promise<void> {
  const { error } = join
    ? await supabase.from("event_participants").insert({ event_id: eventId, user_id: meId })
    : await supabase.from("event_participants").delete().eq("event_id", eventId).eq("user_id", meId);
  fail(error);
}

export async function deleteEvent(id: string): Promise<void> {
  const { error } = await supabase.from("events").delete().eq("id", id);
  fail(error);
}

/* ---------- Leaderboard and own statistics ---------- */

export type LeaderboardRow = Author & { xp: number };

export const leaderboardQuery = queryOptions({
  queryKey: ["leaderboard"],
  queryFn: async (): Promise<LeaderboardRow[]> => {
    const { data, error } = await supabase.rpc("leaderboard", { _limit: 50 });
    fail(error);
    return data ?? [];
  },
  staleTime: 30_000,
});

export type MyStats = { posts: number; likes: number; comments: number; followers: number; following: number; listings: number; communities: number };

export const myStatsQuery = (meId: string) =>
  queryOptions({
    queryKey: ["my-stats", meId],
    queryFn: async (): Promise<MyStats> => {
      if (!meId) return { posts: 0, likes: 0, comments: 0, followers: 0, following: 0, listings: 0, communities: 0 };
      const count = { count: "exact", head: true } as const;
      const [posts, followers, following, listings, communities] = await Promise.all([
        supabase.from("posts").select("id, post_likes(count), comments(count)").eq("author_id", meId).limit(1000),
        supabase.from("follows").select("*", count).eq("following_id", meId),
        supabase.from("follows").select("*", count).eq("follower_id", meId),
        supabase.from("lfg_posts").select("*", count).eq("author_id", meId),
        supabase.from("community_members").select("*", count).eq("user_id", meId),
      ]);
      fail(posts.error ?? followers.error ?? following.error ?? listings.error ?? communities.error);
      const rows = posts.data ?? [];
      return {
        posts: rows.length,
        likes: rows.reduce((sum, r) => sum + (r.post_likes[0]?.count ?? 0), 0),
        comments: rows.reduce((sum, r) => sum + (r.comments[0]?.count ?? 0), 0),
        followers: followers.count ?? 0,
        following: following.count ?? 0,
        listings: listings.count ?? 0,
        communities: communities.count ?? 0,
      };
    },
  });

/* ---------- Invites and coupons ---------- */

export type Referrals = { usedCode: boolean; reward: number; invited: { person: Author; createdAt: string; reward: number }[] };

export const referralsQuery = (meId: string) =>
  queryOptions({
    queryKey: ["referrals", meId],
    queryFn: async (): Promise<Referrals> => {
      if (!meId) return { usedCode: false, reward: 0, invited: [] };
      const { data, error } = await supabase
        .from("referrals")
        .select(`invitee_id, inviter_reward, invitee_reward, created_at, invitee:profiles!referrals_invitee_id_fkey(${AUTHOR})`)
        .order("created_at", { ascending: false });
      fail(error);
      const rows = data ?? [];
      const invited = rows.filter((r) => r.invitee_id !== meId);
      return {
        usedCode: rows.some((r) => r.invitee_id === meId),
        reward: invited.reduce((sum, r) => sum + r.inviter_reward, 0),
        invited: invited.map((r) => ({ person: r.invitee, createdAt: r.created_at, reward: r.inviter_reward })),
      };
    },
  });

/** Uses a friend's invite code; the database allows it once, only for accounts younger than 7 days. */
export async function claimReferral(username: string): Promise<number> {
  const { data, error } = await supabase.rpc("claim_referral", { _username: username });
  fail(error);
  if (typeof data !== "number") throw new Error("Davet sonucu alınamadı");
  return data;
}

export type CouponRedemption = { code: string; jetons: number; created_at: string };

export const couponRedemptionsQuery = (meId: string) =>
  queryOptions({
    queryKey: ["coupon-redemptions", meId],
    queryFn: async (): Promise<CouponRedemption[]> => {
      if (!meId) return [];
      const { data, error } = await supabase
        .from("coupon_redemptions")
        .select("code, jetons, created_at")
        .eq("user_id", meId)
        .order("created_at", { ascending: false });
      fail(error);
      return data ?? [];
    },
  });

/** Redeems a coupon code; the database checks validity, expiry, usage limit and one use per user. */
export async function redeemCoupon(code: string): Promise<number> {
  const { data, error } = await supabase.rpc("redeem_coupon", { _code: code });
  fail(error);
  if (typeof data !== "number") throw new Error("Kupon sonucu alınamadı");
  return data;
}

/* ---------- Decorations, gifts and badges ---------- */

/** Buys a profile decoration; the database checks the balance and charges the price. */
export async function buyDecoration(decoration: number): Promise<number> {
  const { data, error } = await supabase.rpc("buy_decoration", { _decoration: decoration });
  fail(error);
  if (typeof data !== "number") throw new Error("Satın alma sonucu alınamadı");
  return data;
}

/** Sends jetons to a friend; the database requires mutual follows and enough balance. Returns the sender's new balance. */
export async function giftJetons(recipientId: string, amount: number): Promise<number> {
  const { data, error } = await supabase.rpc("gift_jetons", { _recipient: recipientId, _amount: amount });
  fail(error);
  if (typeof data !== "number") throw new Error("Hediye sonucu alınamadı; bakiyeni yenileyip kontrol et.");
  return data;
}

export type Badge = "admin" | "verified";

/** Badges are granted only in the database; everyone signed in can see them. */
export const badgesQuery = queryOptions({
  queryKey: ["badges"],
  queryFn: async (): Promise<Map<string, Badge[]>> => {
    const { data, error } = await supabase.from("user_roles").select("user_id, role");
    fail(error);
    const byUser = new Map<string, Badge[]>();
    for (const row of data ?? []) byUser.set(row.user_id, [...(byUser.get(row.user_id) ?? []), row.role]);
    return byUser;
  },
  staleTime: 10 * 60_000,
});

/** Market badges players are wearing, by user id; shown next to their name everywhere. */
export const wornBadgesQuery = queryOptions({
  queryKey: ["worn-badges"],
  queryFn: async (): Promise<Map<string, number>> => {
    const { data, error } = await supabase.from("profiles").select("id, profile_badge").not("profile_badge", "is", null);
    fail(error);
    const byUser = new Map<string, number>();
    for (const row of data ?? []) if (row.profile_badge !== null) byUser.set(row.id, row.profile_badge);
    return byUser;
  },
  staleTime: 60_000,
});

/* ---------- Notification settings and account ---------- */

export type NotificationSettings = { message_alerts: boolean; message_sound: boolean };

export const notificationSettingsQuery = (meId: string) =>
  queryOptions({
    queryKey: ["notification-settings", meId],
    queryFn: async (): Promise<NotificationSettings> => {
      if (!meId) return { message_alerts: false, message_sound: false };
      const { data, error } = await supabase
        .from("notification_settings")
        .select("message_alerts, message_sound")
        .eq("user_id", meId)
        .maybeSingle();
      fail(error);
      return data ?? { message_alerts: true, message_sound: true };
    },
    staleTime: 5 * 60_000,
  });

export async function saveNotificationSettings(meId: string, settings: NotificationSettings): Promise<void> {
  const { error } = await supabase
    .from("notification_settings")
    .upsert({ user_id: meId, ...settings, updated_at: new Date().toISOString() });
  fail(error);
}

export const accountQuery = queryOptions({
  queryKey: ["account"],
  queryFn: async (): Promise<{ email: string | null; pendingEmail: string | null }> => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return { email: null, pendingEmail: null };
    const { data, error } = await supabase.auth.getUser();
    fail(error);
    return { email: data.user?.email ?? null, pendingEmail: data.user?.new_email ?? null };
  },
});

function authFail(error: { message: string; code?: string | undefined } | null, fallback: string): void {
  if (!error) return;
  const known: Record<string, string> = {
    weak_password: "Bu şifre çok zayıf ya da bilinen bir şifre; daha güçlü bir şifre seç",
    same_password: "Yeni şifren eskisiyle aynı olamaz",
    reauthentication_needed: "Güvenlik için çıkış yapıp tekrar giriş yaptıktan sonra dene",
    email_exists: "Bu e-posta başka bir hesapta kullanılıyor",
    email_address_invalid: "Geçerli bir e-posta adresi yaz",
    validation_failed: "Geçerli bir e-posta adresi yaz",
    over_email_send_rate_limit: "Çok sık denedin; birkaç dakika sonra tekrar dene",
  };
  throw new Error((error.code && known[error.code]) || fallback);
}

export async function changePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  authFail(error, "Şifre değiştirilemedi");
}

/** Sends a confirmation link; the address changes only after it is opened. */
export async function changeEmail(email: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: `${window.location.origin}/auth` });
  authFail(error, "E-posta değiştirilemedi");
}


/* ---------- Community roles, members and stickers ---------- */

export type CommunityRole = Tables<"community_roles">;
export type RoleAssignment = { role_id: string; user_id: string };

export const communityRolesQuery = (communityId: string) =>
  queryOptions({
    queryKey: ["community-roles", communityId],
    queryFn: async (): Promise<{ roles: CommunityRole[]; assignments: RoleAssignment[] }> => {
      const [roles, assignments] = await Promise.all([
        supabase.from("community_roles").select("*").eq("community_id", communityId).order("created_at", { ascending: true }),
        supabase.from("community_member_roles").select("role_id, user_id").eq("community_id", communityId),
      ]);
      fail(roles.error ?? assignments.error);
      return { roles: roles.data ?? [], assignments: assignments.data ?? [] };
    },
  });

export async function createRole(communityId: string, name: string): Promise<void> {
  const { error } = await supabase.from("community_roles").insert({ community_id: communityId, name });
  if (error?.code === "23505") throw new Error("Bu adda bir rol zaten var");
  fail(error);
}

export async function updateRole(
  id: string,
  patch: Partial<Pick<CommunityRole, "color" | "manage_community" | "manage_channels" | "manage_stickers" | "manage_messages">>,
): Promise<void> {
  const { error } = await supabase.from("community_roles").update(patch).eq("id", id);
  fail(error);
}

export async function deleteRole(id: string): Promise<void> {
  const { error } = await supabase.from("community_roles").delete().eq("id", id);
  fail(error);
}

export async function setMemberRole(communityId: string, userId: string, roleId: string, on: boolean): Promise<void> {
  const { error } = on
    ? await supabase.from("community_member_roles").upsert({ community_id: communityId, user_id: userId, role_id: roleId })
    : await supabase.from("community_member_roles").delete().eq("user_id", userId).eq("role_id", roleId);
  fail(error);
}

export const communityMembersQuery = (communityId: string) =>
  queryOptions({
    queryKey: ["community-members", communityId],
    queryFn: async (): Promise<Author[]> => {
      const { data, error } = await supabase
        .from("community_members")
        .select(`member:profiles!community_members_user_id_fkey(${AUTHOR})`)
        .eq("community_id", communityId)
        .order("created_at", { ascending: true })
        .limit(500);
      fail(error);
      return (data ?? []).map((r) => r.member);
    },
  });

export type Sticker = Tables<"community_stickers">;

export const stickersQuery = (communityId: string) =>
  queryOptions({
    queryKey: ["community-stickers", communityId],
    queryFn: async (): Promise<Sticker[]> => {
      const { data, error } = await supabase.from("community_stickers").select("*").eq("community_id", communityId).order("created_at", { ascending: true });
      fail(error);
      return data ?? [];
    },
  });

export async function addSticker(communityId: string, meId: string, name: string, file: File): Promise<void> {
  const path = await uploadImage(meId, file);
  const { error } = await supabase.from("community_stickers").insert({ community_id: communityId, created_by: meId, name, image_path: path });
  fail(error);
}

export async function deleteSticker(id: string): Promise<void> {
  const { error } = await supabase.from("community_stickers").delete().eq("id", id);
  fail(error);
}

export type RoomChat = { id: string; name: string; kind: string; logo_path: string | null; last: { content: string; created_at: string; sender_id: string } | null };

/** The groups and communities I joined, with each one's latest message, for the chats page. */
export const myRoomsQuery = (meId: string) =>
  queryOptions({
    queryKey: ["my-rooms", meId],
    queryFn: async (): Promise<RoomChat[]> => {
      if (!meId) return [];
      const { data, error } = await supabase
        .from("community_members")
        .select("room:communities!community_members_community_id_fkey(id, name, kind, logo_path)")
        .eq("user_id", meId);
      fail(error);
      const rooms = (data ?? []).map((r) => r.room);
      if (rooms.length === 0) return [];
      const { data: messages, error: messageError } = await supabase
        .from("community_messages")
        .select("community_id, content, created_at, sender_id")
        .in("community_id", rooms.map((r) => r.id))
        .order("created_at", { ascending: false })
        .limit(300);
      fail(messageError);
      const last = new Map<string, RoomChat["last"]>();
      for (const m of messages ?? []) if (!last.has(m.community_id)) last.set(m.community_id, m);
      return rooms
        .map((r) => ({ ...r, last: last.get(r.id) ?? null }))
        .sort((a, b) => (b.last?.created_at ?? "").localeCompare(a.last?.created_at ?? "") || a.name.localeCompare(b.name, "tr"));
    },
    refetchInterval: 15_000,
  });

/* ---------- Game accounts ---------- */

export type GameAccount = Pick<Tables<"game_accounts">, "game" | "game_name" | "game_uid">;

export const gameAccountsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["game-accounts", userId],
    queryFn: async (): Promise<GameAccount[]> => {
      if (!userId) return [];
      const { data, error } = await supabase.from("game_accounts").select("game, game_name, game_uid").eq("user_id", userId).order("game");
      fail(error);
      return data ?? [];
    },
  });

/** Replaces my in-game names and IDs with the given list; games missing from it are removed. */
export async function saveGameAccounts(meId: string, accounts: GameAccount[]): Promise<void> {
  const { data: existing, error } = await supabase.from("game_accounts").select("game").eq("user_id", meId);
  fail(error);
  const keep = new Set(accounts.map((a) => a.game));
  for (const row of existing ?? []) {
    if (keep.has(row.game)) continue;
    const removed = await supabase.from("game_accounts").delete().eq("user_id", meId).eq("game", row.game);
    fail(removed.error);
  }
  if (accounts.length === 0) return;
  const saved = await supabase
    .from("game_accounts")
    .upsert(accounts.map((a) => ({ user_id: meId, ...a, updated_at: new Date().toISOString() })));
  fail(saved.error);
}

/* ---------- Display settings ---------- */

export const languageSettingsQuery = (meId: string) => queryOptions({
  queryKey: ["language-settings", meId],
  queryFn: async (): Promise<Locale | null> => {
    if (!meId) return null;
    const { data, error } = await supabase.from("notification_settings").select("locale").eq("user_id", meId).maybeSingle();
    fail(error);
    return data?.locale ? normalizeLocale(data.locale) : null;
  },
});

export async function saveLanguageSettings(meId: string, locale: Locale): Promise<void> {
  const { error } = await supabase.from("notification_settings").upsert({ user_id: meId, locale, updated_at: new Date().toISOString() });
  fail(error);
}

export const displaySettingsQuery = (meId: string) =>
  queryOptions({
    queryKey: ["display-settings", meId],
    queryFn: async (): Promise<DisplaySettings> => {
      if (!meId) return normalizeDisplay(null);
      const { data, error } = await supabase.from("notification_settings").select("theme, ui_scale").eq("user_id", meId).maybeSingle();
      fail(error);
      return normalizeDisplay(data);
    },
    staleTime: 5 * 60_000,
  });

export async function saveDisplaySettings(meId: string, settings: DisplaySettings): Promise<void> {
  const { error } = await supabase.from("notification_settings").upsert({ user_id: meId, ...settings, updated_at: new Date().toISOString() });
  fail(error);
}

/* ---------- NFTs ---------- */

export type NftView = {
  id: string;
  name: string;
  description: string;
  imagePath: string;
  price: number | null;
  createdAt: string;
  owner: Author;
  creator: Author | null;
};

const NFT_SELECT = `id, name, description, image_path, price, created_at, owner:profiles!nfts_owner_id_fkey(${AUTHOR}), creator:profiles!nfts_creator_id_fkey(${AUTHOR})` as const;

type NftRow = { id: string; name: string; description: string; image_path: string; price: number | null; created_at: string; owner: Author; creator: Author | null };
const toNft = (r: NftRow): NftView => ({ id: r.id, name: r.name, description: r.description, imagePath: r.image_path, price: r.price, createdAt: r.created_at, owner: r.owner, creator: r.creator });

/** NFTs that are on sale right now, newest first. */
export const nftMarketQuery = queryOptions({
  queryKey: ["nfts", "market"],
  queryFn: async (): Promise<NftView[]> => {
    const { data, error } = await supabase.from("nfts").select(NFT_SELECT).not("price", "is", null).order("created_at", { ascending: false }).limit(120);
    fail(error);
    return (data ?? []).map(toNft);
  },
});

export const myNftsQuery = (meId: string) =>
  queryOptions({
    queryKey: ["nfts", "mine", meId],
    queryFn: async (): Promise<NftView[]> => {
      if (!meId) return [];
      const { data, error } = await supabase.from("nfts").select(NFT_SELECT).eq("owner_id", meId).order("created_at", { ascending: false }).limit(200);
      fail(error);
      return (data ?? []).map(toNft);
    },
  });

/** Creates an NFT from an image; the database charges the creation fee and rejects it without enough jetons. */
export async function createNft(meId: string, input: { name: string; description: string; file: File }): Promise<void> {
  const path = await uploadImage(meId, input.file);
  const { error } = await supabase.rpc("create_nft", { _name: input.name, _description: input.description, _image_path: path });
  if (error) {
    await supabase.storage.from("media").remove([path]);
    fail(error);
  }
}

/** Puts my NFT on sale for the given jeton price, or takes it off sale with null. */
export async function setNftPrice(id: string, price: number | null): Promise<void> {
  // The generated type marks the price as required; the database accepts null to delist.
  const { error } = await supabase.rpc("set_nft_price", { _nft: id, _price: price as number });
  fail(error);
}

/** Buys an NFT with jetons; the database checks the balance, pays the seller and moves ownership. Returns my new balance. */
export async function buyNft(id: string): Promise<number> {
  const { data, error } = await supabase.rpc("buy_nft", { _nft: id });
  fail(error);
  if (typeof data !== "number") throw new Error("Satın alma sonucu alınamadı; bakiyeni yenileyip kontrol et.");
  return data;
}

/** Deletes my NFT; its image is removed too when I uploaded it myself. */
export async function deleteNft(meId: string, nft: Pick<NftView, "id" | "imagePath">): Promise<void> {
  const { error } = await supabase.from("nfts").delete().eq("id", nft.id);
  fail(error);
  if (nft.imagePath.startsWith(`${meId}/`)) await supabase.storage.from("media").remove([nft.imagePath]);
}

/* ---------- Notifications ---------- */

export type NotificationItem = {
  id: string;
  kind: "follow" | "like" | "comment" | "gift" | "sale" | "post";
  person: Author;
  createdAt: string;
  postId?: string;
  text?: string;
  amount?: number;
};

/** What other players did towards me: follows, likes and comments on my posts, jeton gifts and NFT sales. */
export const notificationsQuery = (meId: string) =>
  queryOptions({
    queryKey: ["notifications", meId],
    queryFn: async (): Promise<NotificationItem[]> => {
      if (!meId) return [];
      const [follows, likes, comments, gifts, sales, alerts] = await Promise.all([
        supabase.from("follows").select(`created_at, person:profiles!follows_follower_id_fkey(${AUTHOR})`).eq("following_id", meId).order("created_at", { ascending: false }).limit(40),
        supabase.from("post_likes").select(`created_at, post_id, person:profiles!post_likes_user_id_fkey(${AUTHOR}), post:posts!inner(author_id)`).eq("post.author_id", meId).neq("user_id", meId).order("created_at", { ascending: false }).limit(40),
        supabase.from("comments").select(`id, created_at, post_id, content, person:profiles!comments_author_id_fkey(${AUTHOR}), post:posts!inner(author_id)`).eq("post.author_id", meId).neq("author_id", meId).order("created_at", { ascending: false }).limit(40),
        supabase.from("jeton_gifts").select(`id, created_at, amount, person:profiles!jeton_gifts_sender_id_fkey(${AUTHOR})`).eq("recipient_id", meId).order("created_at", { ascending: false }).limit(40),
        supabase.from("nft_sales").select(`id, created_at, price, nft_name, person:profiles!nft_sales_buyer_id_fkey(${AUTHOR})`).eq("seller_id", meId).order("created_at", { ascending: false }).limit(40),
        supabase.from("profile_alerts").select("target_id, created_at").eq("user_id", meId),
      ]);
      fail(follows.error ?? likes.error ?? comments.error ?? gifts.error ?? sales.error ?? alerts.error);
      const watched = alerts.data ?? [];
      const posts = watched.length
        ? await supabase.from("posts").select(`id, created_at, author_id, person:profiles!posts_author_id_fkey(${AUTHOR})`).in("author_id", watched.map((a) => a.target_id)).order("created_at", { ascending: false }).limit(40)
        : { data: [], error: null };
      fail(posts.error);
      const items: NotificationItem[] = [
        ...(follows.data ?? []).map((r) => ({ id: `follow-${r.person.id}`, kind: "follow" as const, person: r.person, createdAt: r.created_at })),
        ...(likes.data ?? []).map((r) => ({ id: `like-${r.post_id}-${r.person.id}`, kind: "like" as const, person: r.person, createdAt: r.created_at, postId: r.post_id })),
        ...(comments.data ?? []).map((r) => ({ id: `comment-${r.id}`, kind: "comment" as const, person: r.person, createdAt: r.created_at, postId: r.post_id, text: r.content })),
        ...(gifts.data ?? []).map((r) => ({ id: `gift-${r.id}`, kind: "gift" as const, person: r.person, createdAt: r.created_at, amount: r.amount })),
        ...alertedPosts(posts.data ?? [], watched).map((r) => ({ id: `post-${r.id}`, kind: "post" as const, person: r.person, createdAt: r.created_at, postId: r.id })),
        ...(sales.data ?? []).map((r) => ({ id: `sale-${r.id}`, kind: "sale" as const, person: r.person, createdAt: r.created_at, amount: r.price, text: r.nft_name })),
      ];
      return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 80);
    },
    refetchInterval: 60_000,
  });

export const notificationsSeenQuery = (meId: string) =>
  queryOptions({
    queryKey: ["notifications-seen", meId],
    queryFn: async (): Promise<string | null> => {
      if (!meId) return null;
      const { data, error } = await supabase.from("notification_settings").select("notifications_seen_at").eq("user_id", meId).maybeSingle();
      fail(error);
      return data?.notifications_seen_at ?? null;
    },
    staleTime: 5 * 60_000,
  });

export async function markNotificationsSeen(meId: string): Promise<string> {
  const now = new Date().toISOString();
  const { error } = await supabase.from("notification_settings").upsert({ user_id: meId, notifications_seen_at: now });
  fail(error);
  return now;
}

/* ---------- Blocks and profile alerts ---------- */

export type ProfileRelation = { blocked: boolean; alerts: boolean };

/** What the signed-in player set for another profile: blocked, and alerts for its new posts. */
export const profileRelationQuery = (meId: string, targetId: string) =>
  queryOptions({
    queryKey: ["profile-relation", meId, targetId],
    queryFn: async (): Promise<ProfileRelation> => {
      if (!meId || !targetId) return { blocked: false, alerts: false };
      const [block, alert] = await Promise.all([
        supabase.from("user_blocks").select("blocked_id").eq("blocker_id", meId).eq("blocked_id", targetId).maybeSingle(),
        supabase.from("profile_alerts").select("target_id").eq("user_id", meId).eq("target_id", targetId).maybeSingle(),
      ]);
      fail(block.error ?? alert.error);
      return { blocked: Boolean(block.data), alerts: Boolean(alert.data) };
    },
  });

export async function setBlocked(meId: string, targetId: string, on: boolean): Promise<void> {
  const { error } = on
    ? await supabase.from("user_blocks").upsert({ blocker_id: meId, blocked_id: targetId }, { ignoreDuplicates: true })
    : await supabase.from("user_blocks").delete().eq("blocker_id", meId).eq("blocked_id", targetId);
  fail(error);
}

export async function setProfileAlert(meId: string, targetId: string, on: boolean): Promise<void> {
  const { error } = on
    ? await supabase.from("profile_alerts").upsert({ user_id: meId, target_id: targetId }, { ignoreDuplicates: true })
    : await supabase.from("profile_alerts").delete().eq("user_id", meId).eq("target_id", targetId);
  fail(error);
}

/* ---------- Admin moderation ---------- */

/** An account's ban row; only admins (and the account itself) can read it. `until` null means permanent. */
export const banQuery = (userId: string) =>
  queryOptions({
    queryKey: ["ban", userId],
    queryFn: async (): Promise<{ until: string | null } | null> => {
      const { data, error } = await supabase.from("user_bans").select("until").eq("user_id", userId).maybeSingle();
      fail(error);
      return data;
    },
  });

/** True when the signed-in account is banned right now (an expired temporary ban no longer counts). */
export async function amIBanned(userId: string): Promise<boolean> {
  const { data } = await supabase.from("user_bans").select("until").eq("user_id", userId).maybeSingle();
  return Boolean(data) && (data?.until == null || new Date(data.until).getTime() > Date.now());
}

/** Accounts banned right now, by id: "temp" or "locked"; profile pictures show it everywhere. */
export const banStatesQuery = queryOptions({
  queryKey: ["ban", "states"],
  queryFn: async (): Promise<Map<string, "temp" | "locked">> => {
    const { data, error } = await supabase.rpc("banned_accounts");
    fail(error);
    return new Map((data ?? []).map((row) => [row.user_id, row.kind === "temp" ? "temp" : "locked"]));
  },
  staleTime: 60_000,
});

/** Admin only: bans an account for a listed number of hours or for good (hours null), or lifts the ban. The database checks the caller. */
export async function setBan(userId: string, banned: boolean, hours: number | null): Promise<void> {
  const { error } = await supabase.rpc("admin_set_ban", hours === null ? { _user: userId, _banned: banned } : { _user: userId, _banned: banned, _hours: hours });
  fail(error);
}

export async function setVerified(userId: string, verified: boolean): Promise<void> {
  const { error } = await supabase.rpc("admin_set_verified", { _user: userId, _verified: verified });
  fail(error);
}

/* ---------- Shared game rooms (Minecraft, Among Us, Roblox) ---------- */
export type GameRoomView = Tables<"game_rooms"> & { profiles: Author | null };
export const gameRoomsQuery = queryOptions({
  queryKey: ["game-rooms"],
  queryFn: async (): Promise<GameRoomView[]> => {
    const { data, error } = await supabase.from("game_rooms").select(`*, profiles!game_rooms_host_id_fkey(${AUTHOR})`).gt("expires_at", new Date().toISOString()).order("popularity", { ascending: false }).order("created_at", { ascending: false }).order("id").limit(60);
    fail(error);
    return data ?? [];
  }, staleTime: 30_000,
});
/** One player's open rooms, shown on their profile. */
export const userGameRoomsQuery = (hostId: string) =>
  queryOptions({
    queryKey: ["game-rooms", "host", hostId],
    queryFn: async (): Promise<GameRoomView[]> => {
      const { data, error } = await supabase.from("game_rooms").select(`*, profiles!game_rooms_host_id_fkey(${AUTHOR})`).eq("host_id", hostId).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false });
      fail(error);
      return data ?? [];
    }, staleTime: 30_000,
  });
/** Opens (or replaces) the caller's room for one game and returns its id; the listing lasts six hours. */
export async function shareGameRoom(hostId: string, input: { game: string; title: string; value: string; gamertag?: string; posterPath?: string | null }): Promise<string> {
  const { roomShareSchema } = await import("./game-rooms");
  const room = roomShareSchema.parse(input);
  const { error: removeError } = await supabase.from("game_rooms").delete().eq("host_id", hostId).eq("game", room.game);
  fail(removeError);
  const { data, error } = await supabase.from("game_rooms").insert({ host_id: hostId, ...room, poster_path: input.posterPath ?? null }).select("id").single();
  fail(error);
  if (!data) throw new Error("Oda açılamadı");
  return data.id;
}
export async function removeGameRoom(id: string) {
  const { error } = await supabase.from("game_rooms").delete().eq("id", id);
  fail(error);
}

/* ---------- Inside a room: chat, gifts, moderators, voice seats ---------- */

/** One open room, or null when it closed or cannot be seen. */
export const gameRoomQuery = (roomId: string) =>
  queryOptions({
    queryKey: ["game-rooms", "one", roomId],
    queryFn: async (): Promise<GameRoomView | null> => {
      const { data, error } = await supabase.from("game_rooms").select(`*, profiles!game_rooms_host_id_fkey(${AUTHOR})`).eq("id", roomId).gt("expires_at", new Date().toISOString()).maybeSingle();
      fail(error);
      return data;
    },
    refetchInterval: 10_000,
  });

/** Counts the caller as a visitor once; the database raises the room's popularity. */
export async function visitGameRoom(roomId: string, meId: string): Promise<void> {
  const { error } = await supabase.from("game_room_visits").upsert({ room_id: roomId, user_id: meId }, { onConflict: "room_id,user_id", ignoreDuplicates: true });
  fail(error);
}

/** Host only: the room poster and chat background. */
export async function updateGameRoom(roomId: string, patch: { poster_path?: string | null; background?: string; background_path?: string | null }): Promise<void> {
  const { error } = await supabase.from("game_rooms").update(patch).eq("id", roomId);
  fail(error);
}

export type RoomMessage = Tables<"game_room_messages"> & Reacted & { author: (Author & { chat_bubble: number | null }) | null };
/** The newest 100 messages of a room, oldest first. */
export const roomMessagesQuery = (roomId: string) =>
  queryOptions({
    queryKey: ["room-messages", roomId],
    queryFn: async (): Promise<RoomMessage[]> => {
      const { data, error } = await supabase
        .from("game_room_messages")
        .select(`*, author:profiles!game_room_messages_sender_id_fkey(${AUTHOR}, chat_bubble), ${REACTED}`)
        .eq("room_id", roomId)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(100);
      fail(error);
      return (data ?? []).reverse();
    },
    refetchInterval: 3000,
  });
export async function sendRoomMessage(roomId: string, meId: string, input: { content?: string; imagePath?: string }): Promise<void> {
  const { error } = await supabase.from("game_room_messages").insert({ room_id: roomId, sender_id: meId, content: (input.content ?? "").trim(), image_path: input.imagePath ?? null });
  fail(error);
}
export async function deleteRoomMessage(id: string): Promise<void> {
  const { error } = await supabase.from("game_room_messages").delete().eq("id", id);
  fail(error);
}

/** Ids of the room's moderators. */
export const roomModeratorsQuery = (roomId: string) =>
  queryOptions({
    queryKey: ["room-moderators", roomId],
    queryFn: async (): Promise<(Author & { id: string })[]> => {
      const { data, error } = await supabase.from("game_room_moderators").select(`profiles!game_room_moderators_user_id_fkey(${AUTHOR})`).eq("room_id", roomId).order("created_at");
      fail(error);
      return (data ?? []).flatMap((row) => (row.profiles ? [row.profiles] : []));
    },
    refetchInterval: 15_000,
  });
export async function setRoomModerator(roomId: string, userId: string, on: boolean): Promise<void> {
  const { error } = on
    ? await supabase.from("game_room_moderators").upsert({ room_id: roomId, user_id: userId }, { onConflict: "room_id,user_id", ignoreDuplicates: true })
    : await supabase.from("game_room_moderators").delete().eq("room_id", roomId).eq("user_id", userId);
  fail(error);
}

export type RoomGift = { id: string; amount: number; created_at: string; sender: Author | null };
/** Gifts sent in a room, newest first. */
export const roomGiftsQuery = (roomId: string) =>
  queryOptions({
    queryKey: ["room-gifts", roomId],
    queryFn: async (): Promise<RoomGift[]> => {
      const { data, error } = await supabase.from("jeton_gifts").select(`id, amount, created_at, sender:profiles!jeton_gifts_sender_id_fkey(${AUTHOR})`).eq("room_id", roomId).order("created_at", { ascending: false }).order("id").limit(100);
      fail(error);
      return data ?? [];
    },
    refetchInterval: 5000,
  });
/** Sends jetons to the room's host; returns the sender's new balance. */
export async function giftRoom(roomId: string, amount: number): Promise<number> {
  const { data, error } = await supabase.rpc("gift_room", { _room: roomId, _amount: amount });
  fail(error);
  return data ?? 0;
}

export type RoomSpeaker = { user_id: string; joined_at: string; seen_at: string; profile: Author | null };
/** Players holding a voice seat right now. */
export const roomSpeakersQuery = (roomId: string) =>
  queryOptions({
    queryKey: ["room-speakers", roomId],
    queryFn: async (): Promise<RoomSpeaker[]> => {
      const { VOICE_SEAT_TTL } = await import("./game-rooms");
      const { data, error } = await supabase
        .from("game_room_speakers")
        .select(`user_id, joined_at, seen_at, profile:profiles!game_room_speakers_user_id_fkey(${AUTHOR})`)
        .eq("room_id", roomId)
        .gt("seen_at", new Date(Date.now() - VOICE_SEAT_TTL).toISOString())
        .order("joined_at")
        .order("user_id");
      fail(error);
      return data ?? [];
    },
    refetchInterval: 3000,
  });
/** Takes a voice seat (the database refuses a sixth speaker) and clears connection details left from an earlier visit. */
export async function joinRoomVoice(roomId: string, meId: string): Promise<void> {
  await leaveRoomVoice(roomId, meId);
  const { error } = await supabase.from("game_room_speakers").insert({ room_id: roomId, user_id: meId });
  fail(error);
}
export async function leaveRoomVoice(roomId: string, userId: string): Promise<void> {
  await supabase.from("game_room_signals").delete().eq("room_id", roomId).or(`to_id.eq.${userId},from_id.eq.${userId}`);
  const { error } = await supabase.from("game_room_speakers").delete().eq("room_id", roomId).eq("user_id", userId);
  fail(error);
}
/** Removes another speaker's seat; only the host and moderators may. */
export async function removeRoomSpeaker(roomId: string, userId: string): Promise<void> {
  const { error } = await supabase.from("game_room_speakers").delete().eq("room_id", roomId).eq("user_id", userId);
  fail(error);
}
export async function keepRoomSeat(roomId: string, meId: string): Promise<void> {
  const { error } = await supabase.from("game_room_speakers").update({ seen_at: new Date().toISOString() }).eq("room_id", roomId).eq("user_id", meId);
  fail(error);
}
export type RoomSignal = Tables<"game_room_signals">;
export async function sendRoomSignal(roomId: string, meId: string, toId: string, kind: "offer" | "answer", sdp: string): Promise<void> {
  const { error } = await supabase.from("game_room_signals").insert({ room_id: roomId, from_id: meId, to_id: toId, kind, sdp });
  fail(error);
}
/** Reads and removes the connection details waiting for the caller in a room. */
export async function takeRoomSignals(roomId: string, meId: string): Promise<RoomSignal[]> {
  const { data, error } = await supabase.from("game_room_signals").select("*").eq("room_id", roomId).eq("to_id", meId).order("created_at").order("id");
  fail(error);
  const rows = data ?? [];
  if (rows.length) await supabase.from("game_room_signals").delete().in("id", rows.map((row) => row.id));
  return rows;
}

/* ---------- Group voice chat (same seat and signalling shape as rooms) ---------- */

export const communitySpeakersQuery = (communityId: string) =>
  queryOptions({
    queryKey: ["community-speakers", communityId],
    queryFn: async (): Promise<RoomSpeaker[]> => {
      const { VOICE_SEAT_TTL } = await import("./game-rooms");
      const { data, error } = await supabase
        .from("community_voice_members")
        .select(`user_id, joined_at, seen_at, profile:profiles!community_voice_members_user_id_fkey(${AUTHOR})`)
        .eq("community_id", communityId)
        .gt("seen_at", new Date(Date.now() - VOICE_SEAT_TTL).toISOString())
        .order("joined_at")
        .order("user_id");
      fail(error);
      return data ?? [];
    },
    refetchInterval: 3000,
  });
export async function leaveCommunityVoice(communityId: string, userId: string): Promise<void> {
  await supabase.from("community_voice_signals").delete().eq("community_id", communityId).or(`to_id.eq.${userId},from_id.eq.${userId}`);
  const { error } = await supabase.from("community_voice_members").delete().eq("community_id", communityId).eq("user_id", userId);
  fail(error);
}
/** Takes a seat in the group's voice chat; the database refuses a ninth speaker and non-members. */
export async function joinCommunityVoice(communityId: string, meId: string): Promise<void> {
  await leaveCommunityVoice(communityId, meId);
  const { error } = await supabase.from("community_voice_members").insert({ community_id: communityId, user_id: meId });
  fail(error);
}
/** Group owner only: removes another member's seat. */
export async function removeCommunitySpeaker(communityId: string, userId: string): Promise<void> {
  const { error } = await supabase.from("community_voice_members").delete().eq("community_id", communityId).eq("user_id", userId);
  fail(error);
}
export async function keepCommunitySeat(communityId: string, meId: string): Promise<void> {
  const { error } = await supabase.from("community_voice_members").update({ seen_at: new Date().toISOString() }).eq("community_id", communityId).eq("user_id", meId);
  fail(error);
}
export async function sendCommunitySignal(communityId: string, meId: string, toId: string, kind: "offer" | "answer", sdp: string): Promise<void> {
  const { error } = await supabase.from("community_voice_signals").insert({ community_id: communityId, from_id: meId, to_id: toId, kind, sdp });
  fail(error);
}
export async function takeCommunitySignals(communityId: string, meId: string): Promise<Tables<"community_voice_signals">[]> {
  const { data, error } = await supabase.from("community_voice_signals").select("*").eq("community_id", communityId).eq("to_id", meId).order("created_at").order("id");
  fail(error);
  const rows = data ?? [];
  if (rows.length) await supabase.from("community_voice_signals").delete().in("id", rows.map((row) => row.id));
  return rows;
}

/* ---------- Games hub: per-game leaderboard, chat and counts ---------- */

export type GameLeader = Author & { points: number };
/** Players ranked by the popularity their rooms earned in one game ("" = every game). */
export const gameLeaderboardQuery = (game: string) =>
  queryOptions({
    queryKey: ["game-leaderboard", game],
    queryFn: async (): Promise<GameLeader[]> => {
      const { data, error } = await supabase.rpc("game_leaderboard", { _game: game, _limit: 50 });
      fail(error);
      return data ?? [];
    },
    staleTime: 30_000,
  });

/** How many posts carry a game tag ("" = all posts). */
export const gamePostCountQuery = (gameName: string) =>
  queryOptions({
    queryKey: ["posts", "count", gameName],
    queryFn: async (): Promise<number> => {
      let query = supabase.from("posts").select("id", { count: "exact", head: true }).is("community_id", null);
      if (gameName) query = query.eq("game", gameName);
      const { count, error } = await query;
      fail(error);
      return count ?? 0;
    },
    staleTime: 60_000,
  });

/** How many players put this game on their profile ("" counts everyone with at least one game). */
export const gamePlayerCountQuery = (gameName: string) =>
  queryOptions({
    queryKey: ["profile", "game-count", gameName],
    queryFn: async (): Promise<number> => {
      let query = supabase.from("profiles").select("id", { count: "exact", head: true });
      query = gameName ? query.contains("favorite_games", [gameName]) : query.not("favorite_games", "eq", "{}");
      const { count, error } = await query;
      fail(error);
      return count ?? 0;
    },
    staleTime: 60_000,
  });

export type GameChatMessage = Tables<"game_chat_messages"> & Reacted & { author: (Author & { chat_bubble: number | null }) | null };
/** The newest 100 messages of a game's public chat, oldest first. */
export const gameChatQuery = (game: string) =>
  queryOptions({
    queryKey: ["game-chat", game],
    queryFn: async (): Promise<GameChatMessage[]> => {
      const { data, error } = await supabase
        .from("game_chat_messages")
        .select(`*, author:profiles!game_chat_messages_sender_id_fkey(${AUTHOR}, chat_bubble), ${REACTED}`)
        .eq("game", game)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(100);
      fail(error);
      return (data ?? []).reverse();
    },
    refetchInterval: 3000,
  });
export async function sendGameChat(game: string, meId: string, content: string): Promise<void> {
  const { error } = await supabase.from("game_chat_messages").insert({ game, sender_id: meId, content: content.trim() });
  fail(error);
}
export async function deleteGameChat(id: string): Promise<void> {
  const { error } = await supabase.from("game_chat_messages").delete().eq("id", id);
  fail(error);
}
export const dynamicGamesQuery = queryOptions({
  queryKey: ["games"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("games")
      .select("slug, label, package_name, icon_path")
      .order("created_at", { ascending: true })
      .order("slug", { ascending: true });
    fail(error);
    return data ?? [];
  },
  staleTime: 60_000,
});

export async function registerDetectedGame(input: {
  packageName: string;
  label: string;
  iconPath?: string | null;
}): Promise<string> {
  const { data, error } = await supabase.rpc("register_detected_game", {
    _package_name: input.packageName,
    _label: input.label,
    _icon_path: input.iconPath ?? (null as unknown as string),
  });
  fail(error);
  return data ?? "";
}

/* ---------- Presence, supporters, relations, blocked list ---------- */

/** Tells the database the signed-in player is here now; the database sets the time itself. */
export async function touchPresence(meId: string): Promise<void> {
  const { error } = await supabase.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", meId);
  fail(error);
}

export type OnlinePlayer = Author & { cover_url: string | null; last_seen_at: string | null };

/** Players seen in the last few minutes, newest first. */
export const onlinePlayersQuery = (meId: string) =>
  queryOptions({
    queryKey: ["players", "online", meId],
    queryFn: async (): Promise<OnlinePlayer[]> => {
      const { ONLINE_WINDOW_MS } = await import("./presence");
      let query = supabase
        .from("profiles")
        .select(`${AUTHOR}, cover_url, last_seen_at`)
        .eq("is_guest", false)
        .gt("last_seen_at", new Date(Date.now() - ONLINE_WINDOW_MS).toISOString())
        .order("last_seen_at", { ascending: false })
        .limit(20);
      if (meId) query = query.neq("id", meId);
      const { data, error } = await query;
      fail(error);
      return data ?? [];
    },
    refetchInterval: 60_000,
  });

export type Supporter = Author & { total: number };

/** Players who sent this profile jetons, biggest total first. */
export const supportersQuery = (profileId: string) =>
  queryOptions({
    queryKey: ["supporters", profileId],
    queryFn: async (): Promise<Supporter[]> => {
      const { data, error } = await supabase.rpc("profile_supporters", { _profile: profileId, _limit: 50 });
      fail(error);
      return data ?? [];
    },
    staleTime: 30_000,
  });

export type RelationView = { kind: string; person: Author };

/** The people a player labelled on their own profile (best friend, sibling…). */
export const relationsQuery = (profileId: string) =>
  queryOptions({
    queryKey: ["relations", profileId],
    queryFn: async (): Promise<RelationView[]> => {
      const { data, error } = await supabase
        .from("profile_relations")
        .select(`kind, created_at, person:profiles!profile_relations_other_id_fkey(${AUTHOR})`)
        .eq("user_id", profileId)
        .order("created_at", { ascending: true });
      fail(error);
      return (data ?? []).map((r) => ({ kind: r.kind, person: r.person }));
    },
  });

export async function setRelation(meId: string, otherId: string, kind: string | null): Promise<void> {
  const { error } = kind
    ? await supabase.from("profile_relations").upsert({ user_id: meId, other_id: otherId, kind })
    : await supabase.from("profile_relations").delete().eq("user_id", meId).eq("other_id", otherId);
  fail(error);
}

/** People to pick from when adding someone to "Yakınlarım": name search, newest first. */
export const peoplePickQuery = (meId: string, search: string) =>
  queryOptions({
    queryKey: ["players", "pick", meId, search],
    queryFn: async (): Promise<Author[]> => {
      const term = search.replace(/[,()%*\\"]/g, " ").trim();
      if (term.length < 2) return [];
      const { data, error } = await supabase.from("profiles").select(AUTHOR).neq("id", meId).eq("is_guest", false).ilike("username", `%${term}%`).order("username").limit(12);
      fail(error);
      return data ?? [];
    },
  });

export const PROFILE_PHOTO_MAX = 4;
export type ProfilePhoto = { id: string; path: string };
/** A player's profile album, oldest first (at most four). */
export const profilePhotosQuery = (profileId: string) =>
  queryOptions({
    queryKey: ["profile-photos", profileId],
    queryFn: async (): Promise<ProfilePhoto[]> => {
      const { data, error } = await supabase.from("profile_photos").select("id, path").eq("user_id", profileId).order("created_at").order("id").limit(PROFILE_PHOTO_MAX);
      fail(error);
      return data ?? [];
    },
  });
export async function addProfilePhoto(meId: string, file: File): Promise<void> {
  const path = await uploadImage(meId, file);
  const { error } = await supabase.from("profile_photos").insert({ user_id: meId, path });
  if (error) await supabase.storage.from("media").remove([path]);
  fail(error);
}
export async function removeProfilePhoto(photo: ProfilePhoto): Promise<void> {
  const { error } = await supabase.from("profile_photos").delete().eq("id", photo.id);
  fail(error);
  await supabase.storage.from("media").remove([photo.path]);
}

export type ProfileCommunity = { id: string; name: string; kind: string; game: string | null; logo_path: string | null; banner_path: string | null; is_owner: boolean };
/** Communities a player created or joined, own ones first. */
export const profileCommunitiesQuery = (profileId: string) =>
  queryOptions({
    queryKey: ["profile-communities", profileId],
    queryFn: async (): Promise<ProfileCommunity[]> => {
      const { data, error } = await supabase.rpc("profile_communities", { _profile: profileId });
      fail(error);
      return data ?? [];
    },
    staleTime: 30_000,
  });

/** Everyone the signed-in player blocked, newest first. */
export const blockedPlayersQuery = (meId: string) =>
  queryOptions({
    queryKey: ["profile-relation", "blocked-list", meId],
    queryFn: async (): Promise<Author[]> => {
      if (!meId) return [];
      const { data, error } = await supabase
        .from("user_blocks")
        .select(`created_at, person:profiles!user_blocks_blocked_id_fkey(${AUTHOR})`)
        .eq("blocker_id", meId)
        .order("created_at", { ascending: false });
      fail(error);
      return (data ?? []).map((r) => r.person);
    },
  });
