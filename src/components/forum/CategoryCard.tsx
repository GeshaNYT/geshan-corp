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
          <HelpLink links={group.help_links} />
        </div>
      )}
    </div>
  );
}

/** Блок «Нужна помощь?» с кнопками в Telegram (бот, группа…) */
export function HelpLink({ links }: { links?: { label: string; url: string }[] | null }) {
  const list = (links ?? []).filter((l) => l.url);
  if (!list.length) return null;
  return (
    <div className="rounded-2xl border border-dashed border-primary/50 p-4">
      <p className="flex items-center gap-2 font-medium">
        <LifeBuoy className="h-5 w-5 shrink-0 text-primary" /> Нужна помощь или есть вопрос?
      </p>
      <p className="mt-0.5 text-sm text-muted-foreground">Пишите в Telegram — там ответят.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {list.map((l) => (
          <TelegramButton key={l.url} label={l.label} url={l.url} />
        ))}
      </div>
    </div>
  );
}

export function TelegramButton({ label, url }: { label: string; url: string }) {
  const handle = url.match(/t\.me\/([A-Za-z0-9_]+)/i)?.[1];
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-full border border-[#2AABEE]/50 bg-[#2AABEE]/10 px-3 py-1.5 text-sm transition hover:border-[#2AABEE]"
    >
      <TelegramIcon className="h-4 w-4 text-[#2AABEE]" />
      <span>{label}</span>
      {handle && <span className="text-xs text-muted-foreground">@{handle}</span>}
    </a>
  );
}

/** Значок Telegram (самолётик в круге) */
export function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm5.56 8.16-1.82 8.6c-.14.6-.5.76-1 .47l-2.78-2.05-1.34 1.29c-.15.15-.27.27-.56.27l.2-2.83 5.15-4.65c.22-.2-.05-.31-.35-.11l-6.37 4-2.74-.86c-.6-.19-.6-.6.12-.88l10.7-4.13c.5-.18.93.12.79.88Z" />
    </svg>
  );
}

/** Раздел-ссылки без подразделов (например, «Общение»): только кнопки в Telegram, без тем на сайте */
export function LinksCard({ c }: { c: ForumCategory }) {
  return (
    <div className="rounded-2xl border border-border bg-card/40 p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10">
          <NodeIcon name={c.icon} className="h-5 w-5 text-primary" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{c.title}</span>
          {c.description && (
            <span className="block text-sm text-muted-foreground">{c.description}</span>
          )}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {c.help_links.map((l) => (
          <TelegramButton key={l.url} label={l.label} url={l.url} />
        ))}
      </div>
    </div>
  );
}
