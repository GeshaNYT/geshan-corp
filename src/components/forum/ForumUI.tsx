import { Fragment, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, Lock, MessageSquare, Pin, CheckCircle2, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { authorName, timeAgo, type ForumAuthor, type ForumTopic } from "@/lib/forum";

export function Avatar({ a, size = 32 }: { a?: ForumAuthor | null; size?: number }) {
  const name = authorName(a);
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-muted text-xs font-medium text-muted-foreground"
      style={{ width: size, height: size }}
    >
      {a?.avatar_url ? (
        <img src={a.avatar_url} alt="" className="h-full w-full object-cover" />
      ) : (
        name.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}

export function RoleBadge({ a }: { a?: ForumAuthor | null }) {
  if (!a || a.role === "user") return null;
  return (
    <span className="inline-flex items-center gap-0.5 rounded-full border border-primary/40 px-1.5 text-[10px] text-primary">
      <Shield className="h-2.5 w-2.5" />
      {a.role === "admin" ? "Админ" : "Модератор"}
    </span>
  );
}

export function AuthorLine({
  a,
  at,
  edited,
}: {
  a?: ForumAuthor | null;
  at: string;
  edited?: string | null;
}) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
      <span className="truncate font-medium text-foreground">{authorName(a)}</span>
      <RoleBadge a={a} />
      <span>· {timeAgo(at)}</span>
      {edited && <span>· изменено</span>}
    </span>
  );
}

/** Текст сообщения: переносы строк сохраняются, ссылки кликабельны. HTML не вставляется. */
export function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"»])/g);
  return (
    <div className={cn("whitespace-pre-wrap break-words text-[15px] leading-relaxed", className)}>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a
            key={i}
            href={p}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="text-primary underline-offset-2 hover:underline"
          >
            {p}
          </a>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </div>
  );
}

export function LikeButton({
  count,
  liked,
  onToggle,
}: {
  count: number;
  liked: boolean;
  onToggle: () => unknown;
}) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      title={user ? (liked ? "Убрать лайк" : "Нравится") : "Войдите, чтобы ставить лайки"}
      onClick={async () => {
        if (!user) return;
        setBusy(true);
        try {
          await onToggle();
        } finally {
          setBusy(false);
        }
      }}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition",
        liked
          ? "border-rose-500/50 bg-rose-500/10 text-rose-400"
          : "border-border text-muted-foreground hover:border-rose-500/50 hover:text-rose-400",
        !user && "cursor-default",
      )}
    >
      <Heart className={cn("h-3.5 w-3.5", liked && "fill-current")} />
      {count > 0 && count}
    </button>
  );
}

export function TopicFlags({ t }: { t: ForumTopic }) {
  return (
    <>
      {t.pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-primary" aria-label="Закреплена" />}
      {t.closed && (
        <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-label="Закрыта" />
      )}
      {t.solved && (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-label="Решено" />
      )}
    </>
  );
}

export function TopicRow({ t, sub }: { t: ForumTopic; sub?: ReactNode }) {
  return (
    <Link
      to="/forum/t/$id"
      params={{ id: t.id }}
      className="flex items-start gap-3 rounded-2xl border border-border bg-card/40 p-3 transition hover:border-primary/60"
    >
      <Avatar a={t.author} size={36} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 font-medium">
          <TopicFlags t={t} />
          <span className="line-clamp-2">{t.title}</span>
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
          {sub}
          <span>{authorName(t.author)}</span>
          <span>· {timeAgo(t.last_post_at)}</span>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="h-3.5 w-3.5" />
          {t.reply_count}
        </span>
        {t.like_count > 0 && (
          <span className="inline-flex items-center gap-1">
            <Heart className="h-3.5 w-3.5" />
            {t.like_count}
          </span>
        )}
      </div>
    </Link>
  );
}

export function SignInHint({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
      {children}{" "}
      <Link to="/profile" className="text-primary hover:underline">
        Войти или зарегистрироваться
      </Link>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

export const fieldCls =
  "w-full rounded-xl border border-border bg-background/60 px-3 py-2 text-[15px] outline-none focus:border-primary";
