import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, ChevronRight, LifeBuoy, Lock } from "lucide-react";
import { NodeIcon } from "@/components/NodeIcon";
import type { ForumCategory } from "@/lib/forum";

/** Карточка раздела форума */
export function CategoryCard({ c, sub }: { c: ForumCategory; sub?: string }) {
  return (
    <Link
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
            <Lock className="h-3 w-3 text-muted-foreground" aria-label="Пишет только команда" />
          )}
        </span>
        {(sub || c.description) && (
          <span className="block text-sm text-muted-foreground">{sub || c.description}</span>
        )}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

/** Группа (например, MineCube): карточка, по нажатию раскрывает подразделы */
export function CategoryGroup({ group, items }: { group: ForumCategory; items: ForumCategory[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card/40 p-4 text-left transition hover:border-primary/60"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10">
          <NodeIcon name={group.icon} className="h-5 w-5 text-primary" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{group.title}</span>
          <span className="block text-sm text-muted-foreground">
            {items.map((c) => c.title).join(" · ")}
          </span>
        </span>
        <ChevronDown
          className={
            "h-4 w-4 shrink-0 text-muted-foreground transition " + (open ? "rotate-180" : "")
          }
        />
      </button>
      {open && (
        <div className="ml-5 space-y-2 border-l border-border pl-3">
          {items.map((c) => (
            <CategoryCard key={c.id} c={c} />
          ))}
          <HelpLink url={group.help_url} />
        </div>
      )}
    </div>
  );
}

/** «Нужна помощь? Напишите в бота» — если у группы указана ссылка поддержки */
export function HelpLink({ url }: { url?: string | null }) {
  if (!url) return null;
  const handle = url.match(/t\.me\/([A-Za-z0-9_]+)/i)?.[1];
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 rounded-2xl border border-dashed border-primary/50 p-4 text-sm transition hover:border-primary"
    >
      <LifeBuoy className="h-5 w-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">Нужна помощь или есть вопрос?</span>
        <span className="block text-muted-foreground">
          Напишите {handle ? <span className="text-primary">@{handle}</span> : "в поддержку"} — там
          ответят.
        </span>
      </span>
    </a>
  );
}
