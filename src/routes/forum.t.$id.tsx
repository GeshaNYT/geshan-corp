import { useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  CornerDownRight,
  Lock,
  LockOpen,
  Pencil,
  Pin,
  PinOff,
  Reply,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AuthorLine,
  Avatar,
  Empty,
  LikeButton,
  RichText,
  SignInHint,
  TopicFlags,
  fieldCls,
} from "@/components/forum/ForumUI";
import { useAuth } from "@/lib/auth";
import {
  authorName,
  useForumActions,
  useForumCategories,
  useForumPosts,
  useForumTopic,
  useMyLikes,
  type ForumPost,
  type ForumTopic,
} from "@/lib/forum";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/forum/t/$id")({
  head: () => ({ meta: [{ title: "Тема — Форум Geshan Corporation" }] }),
  component: TopicPage,
});

function TopicPage() {
  const { id } = Route.useParams();
  const { user, isStaff } = useAuth();
  const topic = useForumTopic(id);
  const posts = useForumPosts(id);
  const likes = useMyLikes(id);
  const cats = useForumCategories();
  const actions = useForumActions();
  const navigate = useNavigate();
  const [replyTo, setReplyTo] = useState<ForumPost | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null); // "topic" | post id
  const [draft, setDraft] = useState({ title: "", body: "" });
  const composer = useRef<HTMLTextAreaElement>(null);

  const t = topic.data;
  if (topic.isLoading)
    return (
      <div className="mx-auto max-w-2xl">
        <Empty>Загружаем…</Empty>
      </div>
    );
  if (!t)
    return (
      <div className="mx-auto max-w-2xl">
        <Empty>
          Тема не найдена — возможно, её удалили.{" "}
          <Link to="/forum" className="text-primary hover:underline">
            На форум
          </Link>
        </Empty>
      </div>
    );

  const cat = cats.data?.find((c) => c.id === t.category_id);
  const mine = (authorId: string | null) => Boolean(user && authorId === user.id);
  const liked = (key: string) => Boolean(likes.data?.has(key));
  const byId = new Map((posts.data ?? []).map((p) => [p.id, p]));
  const canReply = Boolean(user) && (!t.closed || isStaff);

  const run = async (fn: () => Promise<unknown>, okMsg?: string) => {
    setBusy(true);
    try {
      await fn();
      if (okMsg) toast.success(okMsg);
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!text.trim()) return;
    if (await run(() => actions.reply(t, text, replyTo?.id ?? null))) {
      setText("");
      setReplyTo(null);
    }
  };

  const startReply = (p: ForumPost | null) => {
    setReplyTo(p);
    setTimeout(() => composer.current?.focus(), 0);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link
        to={cat ? "/forum/$cat" : "/forum"}
        params={cat ? { cat: cat.slug } : undefined}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> {cat?.title ?? "Форум"}
      </Link>

      {/* Сама тема */}
      <article className="rounded-2xl border border-border bg-card/40 p-4">
        {editing === "topic" ? (
          <EditBox
            title={draft.title}
            body={draft.body}
            withTitle
            busy={busy}
            onChange={setDraft}
            onCancel={() => setEditing(null)}
            onSave={async () => {
              if (
                await run(
                  () => actions.updateTopic(t, { title: draft.title, body: draft.body }),
                  "Сохранено",
                )
              )
                setEditing(null);
            }}
          />
        ) : (
          <>
            <h1 className="flex items-start gap-2 font-display text-2xl leading-tight">
              <span className="mt-1.5 flex gap-1">
                <TopicFlags t={t} />
              </span>
              <span>{t.title}</span>
            </h1>
            <div className="mt-2 flex items-center gap-2">
              <Avatar a={t.author} size={28} />
              <AuthorLine a={t.author} at={t.created_at} edited={t.edited_at} />
            </div>
            <RichText text={t.body} className="mt-3" />
          </>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <LikeButton
            count={t.like_count}
            liked={liked(`t:${t.id}`)}
            onToggle={() => run(() => actions.toggleLike(t, { topic: true }, liked(`t:${t.id}`)))}
          />
          {canReply && (
            <SmallBtn onClick={() => startReply(null)} icon={<Reply className="h-3.5 w-3.5" />}>
              Ответить
            </SmallBtn>
          )}
          <TopicTools
            t={t}
            mine={mine(t.author_id)}
            isStaff={isStaff}
            busy={busy}
            onEdit={() => {
              setDraft({ title: t.title, body: t.body });
              setEditing("topic");
            }}
            onPatch={(patch, msg) => run(() => actions.updateTopic(t, patch), msg)}
            onDelete={async () => {
              if (!window.confirm("Удалить тему вместе со всеми ответами?")) return;
              if (await run(() => actions.deleteTopic(t), "Тема удалена"))
                void navigate(
                  cat ? { to: "/forum/$cat", params: { cat: cat.slug } } : { to: "/forum" },
                );
            }}
          />
        </div>
      </article>

      {/* Ответы */}
      <div className="space-y-2">
        {(posts.data ?? []).length > 0 && (
          <p className="px-1 text-sm text-muted-foreground">Ответы: {posts.data!.length}</p>
        )}
        {(posts.data ?? []).map((p) => {
          const quoted = p.reply_to ? byId.get(p.reply_to) : null;
          const canEdit = mine(p.author_id);
          const canDelete = canEdit || isStaff;
          return (
            <div
              key={p.id}
              id={`post-${p.id}`}
              className="rounded-2xl border border-border bg-card/30 p-3"
            >
              <div className="flex items-center gap-2">
                <Avatar a={p.author} size={28} />
                <AuthorLine a={p.author} at={p.created_at} edited={p.edited_at} />
              </div>
              {quoted && (
                <a
                  href={`#post-${quoted.id}`}
                  className="mt-2 block rounded-xl border-l-2 border-primary/60 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground"
                >
                  <span className="flex items-center gap-1 font-medium text-foreground">
                    <CornerDownRight className="h-3 w-3" /> {authorName(quoted.author)}
                  </span>
                  <span className="line-clamp-2">{quoted.body}</span>
                </a>
              )}
              {editing === p.id ? (
                <EditBox
                  body={draft.body}
                  busy={busy}
                  onChange={setDraft}
                  onCancel={() => setEditing(null)}
                  onSave={async () => {
                    if (await run(() => actions.updatePost(t, p.id, draft.body), "Сохранено"))
                      setEditing(null);
                  }}
                />
              ) : (
                <RichText text={p.body} className="mt-2" />
              )}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <LikeButton
                  count={p.like_count}
                  liked={liked(`p:${p.id}`)}
                  onToggle={() =>
                    run(() => actions.toggleLike(t, { postId: p.id }, liked(`p:${p.id}`)))
                  }
                />
                {canReply && (
                  <SmallBtn onClick={() => startReply(p)} icon={<Reply className="h-3.5 w-3.5" />}>
                    Ответить
                  </SmallBtn>
                )}
                {canEdit && editing !== p.id && (
                  <SmallBtn
                    onClick={() => {
                      setDraft({ title: "", body: p.body });
                      setEditing(p.id);
                    }}
                    icon={<Pencil className="h-3.5 w-3.5" />}
                  >
                    Изменить
                  </SmallBtn>
                )}
                {canDelete && (
                  <SmallBtn
                    danger
                    onClick={async () => {
                      if (window.confirm("Удалить это сообщение?"))
                        await run(() => actions.deletePost(t, p.id), "Удалено");
                    }}
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Удалить
                  </SmallBtn>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Поле ответа */}
      {t.closed && !isStaff ? (
        <Empty>
          <Lock className="mr-1 inline h-3.5 w-3.5" /> Тема закрыта — новые ответы оставить нельзя.
        </Empty>
      ) : !user ? (
        <SignInHint>Чтобы ответить или поставить лайк, нужно войти.</SignInHint>
      ) : (
        <div className="sticky bottom-20 space-y-2 rounded-2xl border border-border bg-background/95 p-3 backdrop-blur md:bottom-4">
          {replyTo && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
              <span className="truncate">
                Ответ для <b className="text-foreground">{authorName(replyTo.author)}</b>:{" "}
                {replyTo.body}
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="shrink-0 text-primary"
              >
                ✕
              </button>
            </div>
          )}
          <textarea
            ref={composer}
            className={cn(fieldCls, "min-h-[44px]")}
            rows={2}
            maxLength={10000}
            placeholder="Ваш ответ…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy || !text.trim()}
              onClick={send}
              className="rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"
            >
              Отправить
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TopicTools({
  t,
  mine,
  isStaff,
  busy,
  onEdit,
  onPatch,
  onDelete,
}: {
  t: ForumTopic;
  mine: boolean;
  isStaff: boolean;
  busy: boolean;
  onEdit: () => void;
  onPatch: (patch: Partial<ForumTopic>, msg: string) => void;
  onDelete: () => void;
}) {
  return (
    <>
      {(mine || isStaff) && (
        <SmallBtn
          disabled={busy}
          onClick={() =>
            onPatch({ solved: !t.solved }, t.solved ? "Отметка снята" : "Отмечено как решённое")
          }
          icon={<CheckCircle2 className="h-3.5 w-3.5" />}
          active={t.solved}
        >
          {t.solved ? "Решено" : "Решено?"}
        </SmallBtn>
      )}
      {(mine && !t.closed) || isStaff ? (
        <SmallBtn disabled={busy} onClick={onEdit} icon={<Pencil className="h-3.5 w-3.5" />}>
          Изменить
        </SmallBtn>
      ) : null}
      {isStaff && (
        <>
          <SmallBtn
            disabled={busy}
            onClick={() => onPatch({ pinned: !t.pinned }, t.pinned ? "Откреплено" : "Закреплено")}
            icon={t.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
          >
            {t.pinned ? "Открепить" : "Закрепить"}
          </SmallBtn>
          <SmallBtn
            disabled={busy}
            onClick={() =>
              onPatch({ closed: !t.closed }, t.closed ? "Тема открыта" : "Тема закрыта")
            }
            icon={
              t.closed ? <LockOpen className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />
            }
          >
            {t.closed ? "Открыть" : "Закрыть"}
          </SmallBtn>
        </>
      )}
      {(mine || isStaff) && (
        <SmallBtn
          danger
          disabled={busy}
          onClick={onDelete}
          icon={<Trash2 className="h-3.5 w-3.5" />}
        >
          Удалить
        </SmallBtn>
      )}
    </>
  );
}

function SmallBtn({
  children,
  icon,
  onClick,
  disabled,
  danger,
  active,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition disabled:opacity-50",
        active
          ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
          : danger
            ? "border-border text-muted-foreground hover:border-destructive hover:text-destructive"
            : "border-border text-muted-foreground hover:border-primary hover:text-primary",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

function EditBox({
  title,
  body,
  withTitle,
  busy,
  onChange,
  onSave,
  onCancel,
}: {
  title?: string;
  body: string;
  withTitle?: boolean;
  busy: boolean;
  onChange: (d: { title: string; body: string }) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="mt-2 space-y-2">
      {withTitle && (
        <input
          className={fieldCls}
          maxLength={120}
          value={title}
          onChange={(e) => onChange({ title: e.target.value, body })}
        />
      )}
      <textarea
        className={fieldCls}
        rows={5}
        maxLength={10000}
        value={body}
        onChange={(e) => onChange({ title: title ?? "", body: e.target.value })}
      />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="rounded-full bg-primary px-4 py-1.5 text-sm text-primary-foreground disabled:opacity-50"
        >
          Сохранить
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-border px-4 py-1.5 text-sm"
        >
          Отмена
        </button>
      </div>
    </div>
  );
}
