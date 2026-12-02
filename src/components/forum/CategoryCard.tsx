import { Link } from "@tanstack/react-router";
import { ChevronRight, Lock } from "lucide-react";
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

/** Группа: заголовок раздела верхнего уровня и его подразделы карточками */
export function CategoryGroup({ group, items }: { group: ForumCategory; items: ForumCategory[] }) {
  return (
    <div className="space-y-2">
      <Link
        to="/forum/$cat"
        params={{ cat: group.slug }}
        className="flex items-center gap-2 px-1 pt-2"
      >
        <NodeIcon name={group.icon} className="h-4 w-4 text-primary" />
        <span className="font-display text-xl">{group.title}</span>
      </Link>
      {items.map((c) => (
        <CategoryCard key={c.id} c={c} />
      ))}
    </div>
  );
}
