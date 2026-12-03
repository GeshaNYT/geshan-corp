import { createFileRoute } from "@tanstack/react-router";
import { AdminShortcut } from "@/components/AdminShortcut";
import { CategoryCard, CategoryGroup, LinksCard } from "@/components/forum/CategoryCard";
import { PageHeader } from "@/components/PageHeader";
import { Empty, SignInHint, TopicRow } from "@/components/forum/ForumUI";
import { useAuth } from "@/lib/auth";
import { childrenOf, useForumCategories, useLatestTopics } from "@/lib/forum";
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
        Правила и объявления MineCube, а общение — в наших чатах в Telegram. Читать может каждый,
        отвечать и ставить лайки — после входа.
      </PageHeader>

      {!isSupabaseConfigured && <Empty>Форум работает только на настоящем сайте.</Empty>}

      <section className="space-y-2">
        <div className="flex justify-end">
          <AdminShortcut tab="forum" label="Настроить разделы форума" />
        </div>
        {cats.isLoading && <Empty>Загружаем…</Empty>}
        {childrenOf(cats.data, null).map((g) => {
          const items = childrenOf(cats.data, g.id);
          if (items.length) return <CategoryGroup key={g.id} group={g} items={items} />;
          // Без подразделов, но с кнопками — это раздел-ссылки (общение в Telegram)
          if (g.help_links?.length) return <LinksCard key={g.id} c={g} />;
          return <CategoryCard key={g.id} c={g} />;
        })}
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
