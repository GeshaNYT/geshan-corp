import { Link } from "@tanstack/react-router";
import { Handshake, Send } from "lucide-react";
import { handleFromUrl } from "@/lib/content";
import { useSite } from "@/lib/data";
import { usePartners } from "@/lib/partners";
import { AdminShortcut } from "./AdminShortcut";
import { SectionTitle } from "./PageHeader";

/** Блок «Партнёры»: карточки с названием, описанием, ссылкой и совместными проектами */
export function PartnersSection() {
  const partners = usePartners();
  const site = useSite();
  if (partners.length === 0) return null;

  return (
    <section>
      <SectionTitle
        icon={<Handshake className="h-4 w-4" />}
        title="Партнёры"
        action={<AdminShortcut tab="partners" label="Настроить партнёров" />}
      />
      <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3">
        {partners.map((p) => {
          const handle = handleFromUrl(p.url);
          const joint = p.projects
            .map((slug) => site.bySlug.get(slug))
            .filter((n): n is NonNullable<typeof n> => Boolean(n && !n.hidden));
          return (
            <div
              key={p.id}
              className="flex min-w-[75%] snap-start flex-col rounded-2xl border border-border bg-card/40 p-4 sm:min-w-[45%] md:min-w-0"
            >
              <p className="font-medium">{p.name}</p>
              {p.description && (
                <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
              )}
              {joint.length > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Вместе:{" "}
                  {joint.map((n, i) => (
                    <span key={n.id}>
                      {i > 0 && ", "}
                      <Link
                        to="/p/$slug"
                        params={{ slug: n.slug }}
                        className="text-primary hover:underline"
                      >
                        {n.title}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
              {p.url && (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 self-start text-sm text-primary hover:underline"
                >
                  <Send className="h-3.5 w-3.5" />
                  {handle || "Перейти"}
                </a>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
