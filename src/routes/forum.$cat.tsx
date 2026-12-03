import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Lock, Plus } from "lucide-react";
import { toast } from "sonner";
import { NodeIcon } from "@/components/NodeIcon";
import { Empty, SignInHint, TopicRow, fieldCls } from "@/components/forum/ForumUI";
import { useAuth } from "@/lib/auth";
import { childrenOf, useForumActions, useForumCategories, useForumTopics } from "@/lib/forum";
import { CategoryCard, HelpLink } from "@/components/forum/CategoryCard";

export const Route = createFileRoute("/forum/$cat")({
  head: () => ({ meta: [{ title: "Форум — Geshan Corporation" }] }),
  component: CategoryPage,
});

function CategoryPage() {
  const { cat: slug } = Route.useParams();
  const { user, isStaff } = useAuth();
  const cats = useForumCategories();
  const cat = cats.data?.find((c) => c.slug === slug);
  const parent = cat?.parent_id ? cats.data?.find((c) => c.id === cat.parent_id) : undefined;
  const subs = cat ? childrenOf(cats.data, cat.id) : [];
  const topics = useForumTopics(cat?.id);
  const actions = useForumActions();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);

  if (cats.isSuccess && !cat)
    return (
      <div className="mx-auto max-w-2xl">
        <Empty>
          Такого раздела нет.{" "}
          <Link to="/forum" className="text-primary hover:underline">
            Ко всем разделам
          </Link>
        </Empty>
      </div>
    );

  // В группе (MineCube, GeLink…) темы не создаются — только в её подразделах
  const canPost =
    Boolean(user) && Boolean(cat) && subs.length === 0 && (!cat!.staff_only || isStaff);

  const submit = async () => {
    if (!cat) return;
    if (title.trim().length < 3) return toast.error("Название — хотя бы 3 символа");
    if (!body.trim()) return toast.error("Напишите текст темы");
    setBusy(true);
    try {
      const id = await actions.createTopic(cat.id, title, body, isStaff && pinned);
      toast.success("Тема создана");
      void navigate({ to: "/forum/t/$id", params: { id } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link
        to={parent ? "/forum/$cat" : "/forum"}
        params={parent ? { cat: parent.slug } : undefined}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> {parent?.title ?? "Форум"}
      </Link>

      {cat && (
        <header className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-primary/30 bg-primary/10">
            <NodeIcon name={cat.icon} className="h-6 w-6 text-primary" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-3xl leading-tight">{cat.title}</h1>
            {cat.description && <p className="text-sm text-muted-foreground">{cat.description}</p>}
          </div>
        </header>
      )}

      {cat?.staff_only && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="h-3 w-3" /> Темы здесь публикует команда. Читать и ставить лайки может
          каждый.
        </p>
      )}

      {subs.length > 0 && (
        <div className="space-y-2">
          {subs.map((c) => (
            <CategoryCard key={c.id} c={c} />
          ))}
        </div>
      )}

      <HelpLink links={cat?.help_links?.length ? cat.help_links : parent?.help_links} />

      {canPost && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          <Plus className="h-4 w-4" /> Новая тема
        </button>
      )}

      {open && (
        <div className="space-y-3 rounded-2xl border border-primary/50 bg-card/60 p-4">
          <input
            className={fieldCls}
            placeholder="Название темы"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className={fieldCls}
            rows={6}
            maxLength={10000}
            placeholder="Текст. Ссылки станут кликабельными."
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          {isStaff && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
              />
              Закрепить наверху
            </label>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={submit}
              className="rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"
            >
              Опубликовать
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-border px-4 py-2 text-sm"
            >
              Отмена
            </button>
          </div>
        </div>
      )}

      {!user && cat && !cat.staff_only && subs.length === 0 && (
        <SignInHint>Чтобы создать тему, нужно войти.</SignInHint>
      )}

      <div className="space-y-2">
        {(cats.isLoading || topics.isLoading) && <Empty>Загружаем…</Empty>}
        {topics.data?.length === 0 && subs.length === 0 && (
          <Empty>В этом разделе пока нет тем.</Empty>
        )}
        {(topics.data ?? []).map((t) => (
          <TopicRow key={t.id} t={t} />
        ))}
      </div>
    </div>
  );
}
