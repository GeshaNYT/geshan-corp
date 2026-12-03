// Форум: категории → темы → ответы, лайки. Данные в Supabase (таблицы forum_*),
// права проверяет база (RLS + триггеры), здесь — только запросы и кэш.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

export interface ForumAuthor {
  id: string;
  username: string | null;
  avatar_url: string | null;
  role: "user" | "moderator" | "admin";
}

export interface ForumCategory {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  staff_only: boolean;
  sort: number;
  /** родительский раздел (MineCube → Правила); у групп верхнего уровня — null */
  parent_id: string | null;
  /** ссылка «Нужна помощь?» — например, бот поддержки (показывается в группе и её разделах) */
  help_url: string;
  /** кнопки «Нужна помощь?»: бот, группа и т.д. */
  help_links: { label: string; url: string }[];
}

export interface ForumTopic {
  id: string;
  category_id: string;
  author_id: string | null;
  title: string;
  body: string;
  pinned: boolean;
  closed: boolean;
  solved: boolean;
  reply_count: number;
  like_count: number;
  last_post_at: string;
  created_at: string;
  edited_at: string | null;
  author?: ForumAuthor | null;
}

export interface ForumPost {
  id: string;
  topic_id: string;
  author_id: string | null;
  reply_to: string | null;
  body: string;
  like_count: number;
  created_at: string;
  edited_at: string | null;
  author?: ForumAuthor | null;
}

const AUTHOR = "author:profiles(id, username, avatar_url, role)";

function db() {
  if (!supabase) throw new Error("Форум работает только с подключённой базой");
  return supabase;
}
function ok<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(ruForumError(r.error.message));
  return r.data as T;
}
export function ruForumError(m: string) {
  if (/row-level security|violates row-level|permission denied/i.test(m))
    return "Нет прав на это действие";
  if (/forum_topics_title_check|title/i.test(m) && /check/i.test(m))
    return "Название темы — от 3 до 120 символов";
  if (/body.*check|check.*body/i.test(m)) return "Сообщение пустое или слишком длинное";
  if (/duplicate key/i.test(m)) return "Уже сделано";
  return m;
}

export const forumKeys = {
  cats: ["forum", "cats"] as const,
  topics: (catId: string) => ["forum", "topics", catId] as const,
  latest: ["forum", "latest"] as const,
  topic: (id: string) => ["forum", "topic", id] as const,
  posts: (id: string) => ["forum", "posts", id] as const,
  myLikes: (topicId: string, uid: string | null) => ["forum", "likes", topicId, uid] as const,
};

const enabled = typeof window !== "undefined" && Boolean(supabase);

export function useForumCategories() {
  return useQuery({
    queryKey: forumKeys.cats,
    enabled,
    staleTime: 60_000,
    queryFn: async () =>
      ok(await db().from("forum_categories").select("*").order("sort")) as ForumCategory[],
  });
}

export function useForumTopics(categoryId: string | undefined) {
  return useQuery({
    queryKey: forumKeys.topics(categoryId ?? ""),
    enabled: enabled && Boolean(categoryId),
    staleTime: 15_000,
    queryFn: async () =>
      ok(
        await db()
          .from("forum_topics")
          .select(`*, ${AUTHOR}`)
          .eq("category_id", categoryId!)
          .order("pinned", { ascending: false })
          .order("last_post_at", { ascending: false })
          .limit(100),
      ) as ForumTopic[],
  });
}

/** Последние активные темы по всему форуму — для главной страницы форума */
export function useLatestTopics(limit = 8) {
  return useQuery({
    queryKey: forumKeys.latest,
    enabled,
    staleTime: 15_000,
    queryFn: async () =>
      ok(
        await db()
          .from("forum_topics")
          .select(`*, ${AUTHOR}`)
          .order("last_post_at", { ascending: false })
          .limit(limit),
      ) as ForumTopic[],
  });
}

export function useForumTopic(id: string) {
  return useQuery({
    queryKey: forumKeys.topic(id),
    enabled,
    staleTime: 10_000,
    queryFn: async () =>
      ok(
        await db().from("forum_topics").select(`*, ${AUTHOR}`).eq("id", id).maybeSingle(),
      ) as ForumTopic | null,
  });
}

export function useForumPosts(topicId: string) {
  return useQuery({
    queryKey: forumKeys.posts(topicId),
    enabled,
    staleTime: 10_000,
    queryFn: async () =>
      ok(
        await db()
          .from("forum_posts")
          .select(`*, ${AUTHOR}`)
          .eq("topic_id", topicId)
          .order("created_at")
          .limit(500),
      ) as ForumPost[],
  });
}

/** Что я лайкнул в этой теме: сама тема и ответы */
export function useMyLikes(topicId: string) {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  return useQuery({
    queryKey: forumKeys.myLikes(topicId, uid),
    enabled: enabled && Boolean(uid),
    staleTime: 30_000,
    queryFn: async () => {
      const posts = ok(
        await db().from("forum_posts").select("id").eq("topic_id", topicId).limit(500),
      ) as { id: string }[];
      const ids = posts.map((p) => p.id);
      const [t, p] = await Promise.all([
        db().from("forum_likes").select("topic_id").eq("user_id", uid!).eq("topic_id", topicId),
        ids.length
          ? db().from("forum_likes").select("post_id").eq("user_id", uid!).in("post_id", ids)
          : Promise.resolve({ data: [], error: null }),
      ]);
      const set = new Set<string>();
      if ((ok(t) as { topic_id: string }[]).length) set.add(`t:${topicId}`);
      for (const r of ok(p) as { post_id: string }[]) set.add(`p:${r.post_id}`);
      return set;
    },
  });
}

/** Все действия форума; после каждого обновляет нужные списки */
export function useForumActions() {
  const qc = useQueryClient();
  const refresh = (topicId?: string, categoryId?: string) => {
    void qc.invalidateQueries({ queryKey: forumKeys.latest });
    if (categoryId) void qc.invalidateQueries({ queryKey: forumKeys.topics(categoryId) });
    if (topicId) {
      void qc.invalidateQueries({ queryKey: forumKeys.topic(topicId) });
      void qc.invalidateQueries({ queryKey: forumKeys.posts(topicId) });
      void qc.invalidateQueries({ queryKey: ["forum", "likes", topicId] });
    }
  };

  return {
    async createTopic(categoryId: string, title: string, body: string, pinned = false) {
      const t = ok(
        await db()
          .from("forum_topics")
          .insert({ category_id: categoryId, title: title.trim(), body: body.trim(), pinned })
          .select("id")
          .single(),
      ) as { id: string };
      refresh(undefined, categoryId);
      return t.id;
    },
    async updateTopic(t: ForumTopic, patch: Partial<ForumTopic>) {
      ok(await db().from("forum_topics").update(patch).eq("id", t.id));
      refresh(t.id, t.category_id);
    },
    async deleteTopic(t: ForumTopic) {
      ok(await db().from("forum_topics").delete().eq("id", t.id));
      refresh(undefined, t.category_id);
    },
    async reply(t: ForumTopic, body: string, replyTo: string | null) {
      ok(
        await db()
          .from("forum_posts")
          .insert({ topic_id: t.id, body: body.trim(), reply_to: replyTo }),
      );
      refresh(t.id, t.category_id);
    },
    async updatePost(t: ForumTopic, postId: string, body: string) {
      ok(await db().from("forum_posts").update({ body: body.trim() }).eq("id", postId));
      refresh(t.id, t.category_id);
    },
    async deletePost(t: ForumTopic, postId: string) {
      ok(await db().from("forum_posts").delete().eq("id", postId));
      refresh(t.id, t.category_id);
    },
    async toggleLike(t: ForumTopic, target: { topic?: true; postId?: string }, liked: boolean) {
      const col: Record<string, string> = target.postId
        ? { post_id: target.postId }
        : { topic_id: t.id };
      if (liked) {
        const { data: u } = await db().auth.getUser();
        let q = db().from("forum_likes").delete().eq("user_id", u.user!.id);
        q = target.postId ? q.eq("post_id", target.postId) : q.eq("topic_id", t.id);
        ok(await q);
      } else {
        ok(await db().from("forum_likes").insert(col));
      }
      refresh(t.id, t.category_id);
    },
  };
}

/** Подразделы раздела, по порядку */
export function childrenOf(cats: ForumCategory[] | undefined, parentId: string | null) {
  return (cats ?? [])
    .filter((c) => (c.parent_id ?? null) === parentId)
    .sort((a, b) => a.sort - b.sort);
}

export const forumCategoriesApi = {
  async save(c: Partial<ForumCategory> & { title: string; slug: string }) {
    const { id, ...rest } = c;
    if (id) ok(await db().from("forum_categories").update(rest).eq("id", id));
    else ok(await db().from("forum_categories").insert(rest));
  },
  async remove(id: string) {
    ok(await db().from("forum_categories").delete().eq("id", id));
  },
  async reorder(ids: string[]) {
    await Promise.all(
      ids.map((id, i) => db().from("forum_categories").update({ sort: i }).eq("id", id)),
    );
  },
};

/** «5 минут назад», «вчера», «3 дек» */
export function timeAgo(iso: string) {
  const d = new Date(iso);
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return "только что";
  if (s < 3600) return `${Math.floor(s / 60)} мин назад`;
  if (s < 86400) return `${Math.floor(s / 3600)} ч назад`;
  if (s < 172800) return "вчера";
  return d.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}),
  });
}

export function authorName(a: ForumAuthor | null | undefined) {
  return a?.username || "Пользователь";
}
