import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Check, Handshake, Pencil, Plus, Trash2, X } from "lucide-react";
import { normalizeChannelUrl } from "@/lib/content";
import { useSite } from "@/lib/data";
import { newPartnerId, usePartners, useSavePartners, type Partner } from "@/lib/partners";

type Draft = Partner;
const EMPTY = (): Draft => ({ id: "", name: "", url: "", description: "", projects: [] });

/** Вкладка «Партнёры»: добавить, изменить, переставить, удалить */
export function PartnersAdmin() {
  const partners = usePartners();
  const savePartners = useSavePartners();
  const site = useSite();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const projects = site.nodes
    .filter((n) => n.kind === "project")
    .sort((a, b) => a.title.localeCompare(b.title));

  const persist = async (list: Partner[], ok: string) => {
    setBusy(true);
    try {
      await savePartners(list);
      toast.success(ok);
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) return toast.error("Укажи название");
    const item: Partner = {
      ...draft,
      id: draft.id || newPartnerId(),
      name,
      url: draft.url.trim() ? normalizeChannelUrl(draft.url) : "",
      description: draft.description.trim(),
    };
    const list = draft.id
      ? partners.map((p) => (p.id === draft.id ? item : p))
      : [...partners, item];
    if (await persist(list, draft.id ? "Партнёр сохранён" : "Партнёр добавлен")) setDraft(null);
  };

  const move = (i: number, d: -1 | 1) => {
    const list = [...partners];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    void persist(list, "Порядок сохранён");
  };

  const remove = (p: Partner) => {
    if (!window.confirm(`Удалить партнёра «${p.name}»?`)) return;
    void persist(
      partners.filter((x) => x.id !== p.id),
      "Партнёр удалён",
    );
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Партнёры показываются на главной и на странице «О нас» в этом порядке. Если список пуст,
        блок скрыт.
      </p>

      <div className="space-y-2">
        {partners.map((p, i) =>
          draft?.id === p.id ? (
            <Editor
              key={p.id}
              draft={draft}
              setDraft={setDraft}
              projects={projects}
              busy={busy}
              onSave={save}
            />
          ) : (
            <div
              key={p.id}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card/40 p-3"
            >
              <Handshake className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {p.description || p.url || "—"}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <IconBtn label="Выше" disabled={busy || i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp className="h-4 w-4" />
                </IconBtn>
                <IconBtn
                  label="Ниже"
                  disabled={busy || i === partners.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown className="h-4 w-4" />
                </IconBtn>
                <IconBtn label="Изменить" disabled={busy} onClick={() => setDraft({ ...p })}>
                  <Pencil className="h-4 w-4" />
                </IconBtn>
                <IconBtn label="Удалить" disabled={busy} onClick={() => remove(p)}>
                  <Trash2 className="h-4 w-4" />
                </IconBtn>
              </div>
            </div>
          ),
        )}
      </div>

      {draft && !draft.id ? (
        <Editor draft={draft} setDraft={setDraft} projects={projects} busy={busy} onSave={save} />
      ) : (
        <button
          type="button"
          onClick={() => setDraft(EMPTY())}
          className="inline-flex items-center gap-2 rounded-full border border-dashed border-primary/60 px-4 py-2 text-sm text-primary"
        >
          <Plus className="h-4 w-4" /> Добавить партнёра
        </button>
      )}
    </div>
  );
}

function Editor({
  draft,
  setDraft,
  projects,
  busy,
  onSave,
}: {
  draft: Draft;
  setDraft: (d: Draft | null) => void;
  projects: { slug: string; title: string }[];
  busy: boolean;
  onSave: () => void;
}) {
  const toggle = (slug: string) =>
    setDraft({
      ...draft,
      projects: draft.projects.includes(slug)
        ? draft.projects.filter((s) => s !== slug)
        : [...draft.projects, slug],
    });
  const input =
    "w-full rounded-xl border border-border bg-background/60 px-3 py-2 text-sm outline-none focus:border-primary";
  return (
    <div className="space-y-3 rounded-2xl border border-primary/50 bg-card/60 p-4">
      <input
        className={input}
        placeholder="Название, например RomaForge"
        value={draft.name}
        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
      />
      <input
        className={input}
        placeholder="Ссылка: @канал, t.me/… или сайт"
        value={draft.url}
        onChange={(e) => setDraft({ ...draft, url: e.target.value })}
      />
      <textarea
        className={input}
        rows={2}
        placeholder="Пара слов о партнёре (необязательно)"
        value={draft.description}
        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
      />
      <div>
        <p className="mb-2 text-xs text-muted-foreground">Совместные проекты (необязательно)</p>
        <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
          {projects.map((n) => {
            const on = draft.projects.includes(n.slug);
            return (
              <button
                key={n.slug}
                type="button"
                onClick={() => toggle(n.slug)}
                className={
                  "rounded-full border px-3 py-1 text-xs transition " +
                  (on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground")
                }
              >
                {n.title}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"
        >
          <Check className="h-4 w-4" /> Сохранить
        </button>
        <button
          type="button"
          onClick={() => setDraft(null)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm"
        >
          <X className="h-4 w-4" /> Отмена
        </button>
      </div>
    </div>
  );
}

function IconBtn({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted-foreground transition hover:border-primary hover:text-primary disabled:opacity-30"
    >
      {children}
    </button>
  );
}
