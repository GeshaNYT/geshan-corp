import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Lock } from "lucide-react";
import { AdminShortcut } from "@/components/AdminShortcut";
import { NodeIcon } from "@/components/NodeIcon";
import { PageHeader } from "@/components/PageHeader";
import { Empty, SignInHint, TopicRow } from "@/components/forum/ForumUI";
import { useAuth } from "@/lib/auth";
import { useForumCategories, useLatestTopics } from "@/lib/forum";
import { isSupabaseConfigured } from "@/lib/supabase";

export const Route = createFileRoute("/forum/")({
  head: () => ({ meta: [{ title: "Форум — Geshan Corporation" }] }),
  component: ForumHome,
});

function ForumHome() {
  const { user } = useAuth();
  const cats = useForumCategories();
  const latest = useLatestTopics();
  const catById = new Map((cats.data ?? []).map((c) => [c.id, c]));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader eyebrow="Сообщество" title="Форум">
        Объявления, вопросы, идеи и общение. Читать может каждый, а писать и ставить лайки — после
        входа.
      </PageHeader>

      {!isSupabaseConfigured && <Empty>Форум работает только на настоящем сайте.</Empty>}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl">Разделы</h2>
          <AdminShortcut tab="forum" label="Настроить разделы форума" />
        </div>
        {cats.isLoading && <Empty>Загружаем…</Empty>}
        {(cats.data ?? []).map((c) => (
          <Link
            key={c.id}
            to="/forum/$cat"
            params={{ cat: c.slug }}
            className="flex items-center gap-3 rounded-2xl border border-border bg-card/40 p-4 transition hover:border-primary/60"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10">
              <NodeIcon name={c.icon} className="h-5 w-5 text-primary" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 font-medium">
                {c.title}
                {c.staff_only && (
                  <Lock
                    className="h-3 w-3 text-muted-foreground"
                    aria-label="Пишет только команда"
                  />
                )}
              </span>
              {c.description && (
                <span className="block text-sm text-muted-foreground">{c.description}</span>
              )}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-2xl">Последние темы</h2>
        {latest.data?.length === 0 && <Empty>Пока ни одной темы — начните первую!</Empty>}
        {(latest.data ?? []).map((t) => (
          <TopicRow
            key={t.id}
            t={t}
            sub={
              catById.get(t.category_id) && (
                <span className="text-primary">{catById.get(t.category_id)!.title} ·</span>
              )
            }
          />
        ))}
      </section>

      {!user && isSupabaseConfigured && (
        <SignInHint>Чтобы создавать темы, отвечать и ставить лайки, нужно войти.</SignInHint>
      )}
    </div>
  );
}
