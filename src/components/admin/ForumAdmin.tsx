import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Check, Lock, Pencil, Plus, Trash2, X } from "lucide-react";
import { NodeIcon } from "@/components/NodeIcon";
import {
  childrenOf,
  forumCategoriesApi,
  forumKeys,
  useForumCategories,
  type ForumCategory,
} from "@/lib/forum";
import { slugify } from "@/lib/data";

type Draft = Pick<
  ForumCategory,
  "title" | "slug" | "description" | "icon" | "staff_only" | "parent_id"
> & {
  id?: string;
  /** кнопки помощи строками: «Бот поддержки — @GeshanCo_bot» */
  helpText: string;
};
const EMPTY: Draft = {
  title: "",
  slug: "",
  description: "",
  icon: "MessageCircle",
  staff_only: false,
  parent_id: null,
  helpText: "",
};
const ICONS = [
  "MessageCircle",
  "Star",
  "Sparkles",
  "Bug",
  "Users",
  "Server",
  "Gamepad2",
  "Bot",
  "Rocket",
  "Heart",
  "FileText",
  "Search",
];

/** Вкладка «Форум»: разделы форума */
export function ForumAdmin() {
  const qc = useQueryClient();
  const { data: cats = [] } = useForumCategories();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  // Разделы деревом: группа, под ней её подразделы
  const ordered = childrenOf(cats, null).flatMap((g) => [
    { c: g, depth: 0 },
    ...childrenOf(cats, g.id).map((c) => ({ c, depth: 1 })),
  ]);
  const groups = childrenOf(cats, null);

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    try {
      await fn();
      await qc.invalidateQueries({ queryKey: forumKeys.cats });
      toast.success(msg);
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
    const title = draft.title.trim();
    const slug = (draft.slug.trim() || slugify(title))
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .slice(0, 40);
    if (!title) return toast.error("Укажи название раздела");
    if (!slug) return toast.error("Укажи адрес латиницей, например questions");
    const ok = await run(
      () =>
        forumCategoriesApi.save({
          ...(({ helpText: _h, ...rest }) => rest)(draft),
          title,
          slug,
          description: draft.description.trim(),
          parent_id: draft.parent_id || null,
          help_links: parseHelp(draft.helpText),
          sort: draft.id ? undefined : childrenOf(cats, draft.parent_id || null).length,
        }),
      draft.id ? "Раздел сохранён" : "Раздел добавлен",
    );
    if (ok) setDraft(null);
  };

  const move = (c: ForumCategory, d: -1 | 1) => {
    const ids = childrenOf(cats, c.parent_id ?? null).map((x) => x.id);
    const i = ids.indexOf(c.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    void run(() => forumCategoriesApi.reorder(ids), "Порядок сохранён");
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Разделы форума: группы (MineCube, GeLink…) и подразделы внутри них. Темы создаются в
        подразделах. Если включить «Пишет только команда», темы там создают только админ и
        модераторы (удобно для объявлений и правил), а читать, отвечать и лайкать могут все.
        Модераторов назначают во вкладке «Люди».
      </p>
      <div className="space-y-2">
        {ordered.map(({ c, depth }) =>
          draft?.id === c.id ? (
            <Editor
              key={c.id}
              draft={draft}
              setDraft={setDraft}
              busy={busy}
              onSave={save}
              groups={groups.filter((g) => g.id !== c.id)}
            />
          ) : (
            <div
              key={c.id}
              className={
                "flex items-center gap-3 rounded-2xl border border-border bg-card/40 p-3 " +
                (depth ? "ml-6" : "")
              }
            >
              <NodeIcon name={c.icon} className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate font-medium">
                  {c.title}
                  {c.staff_only && <Lock className="h-3 w-3 text-muted-foreground" />}
                </p>
                <p className="truncate text-xs text-muted-foreground">/forum/{c.slug}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <IconBtn label="Выше" disabled={busy} onClick={() => move(c, -1)}>
                  <ArrowUp className="h-4 w-4" />
                </IconBtn>
                <IconBtn label="Ниже" disabled={busy} onClick={() => move(c, 1)}>
                  <ArrowDown className="h-4 w-4" />
                </IconBtn>
                <IconBtn
                  label="Изменить"
                  disabled={busy}
                  onClick={() => setDraft({ ...c, helpText: helpToText(c.help_links) })}
                >
                  <Pencil className="h-4 w-4" />
                </IconBtn>
                <IconBtn
                  label="Удалить"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Удалить раздел «${c.title}» вместе со всеми темами и ответами? Это нельзя отменить.`,
                      )
                    )
                      void run(() => forumCategoriesApi.remove(c.id), "Раздел удалён");
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </IconBtn>
              </div>
            </div>
          ),
        )}
      </div>
      {draft && !draft.id ? (
        <Editor draft={draft} setDraft={setDraft} busy={busy} onSave={save} groups={groups} />
      ) : (
        <button
          type="button"
          onClick={() => setDraft({ ...EMPTY })}
          className="inline-flex items-center gap-2 rounded-full border border-dashed border-primary/60 px-4 py-2 text-sm text-primary"
        >
          <Plus className="h-4 w-4" /> Добавить раздел
        </button>
      )}
    </div>
  );
}

function Editor({
  draft,
  setDraft,
  busy,
  onSave,
  groups,
}: {
  draft: Draft;
  setDraft: (d: Draft | null) => void;
  busy: boolean;
  onSave: () => void;
  groups: ForumCategory[];
}) {
  const input =
    "w-full rounded-xl border border-border bg-background/60 px-3 py-2 text-sm outline-none focus:border-primary";
  return (
    <div className="space-y-3 rounded-2xl border border-primary/50 bg-card/60 p-4">
      <input
        className={input}
        placeholder="Название, например «Вопросы»"
        maxLength={60}
        value={draft.title}
        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
      />
      <input
        className={input}
        placeholder="Адрес латиницей (необязательно), например questions"
        maxLength={40}
        value={draft.slug}
        onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
      />
      <input
        className={input}
        placeholder="Короткое описание (необязательно)"
        maxLength={200}
        value={draft.description}
        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
      />
      <label className="block text-xs text-muted-foreground">
        Кнопки «Нужна помощь?» (необязательно), по одной в строке
        <textarea
          className={input + " mt-1"}
          rows={2}
          placeholder={"Бот поддержки — @GeshanCo_bot\nГруппа сервера — https://t.me/chat_minecube"}
          value={draft.helpText}
          onChange={(e) => setDraft({ ...draft, helpText: e.target.value })}
        />
      </label>
      <label className="block text-xs text-muted-foreground">
        Где находится
        <select
          className={input + " mt-1"}
          value={draft.parent_id ?? ""}
          onChange={(e) => setDraft({ ...draft, parent_id: e.target.value || null })}
        >
          <option value="">Отдельная группа (верхний уровень)</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              Внутри «{g.title}»
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap gap-1.5">
        {ICONS.map((ic) => (
          <button
            key={ic}
            type="button"
            title={ic}
            onClick={() => setDraft({ ...draft, icon: ic })}
            className={
              "grid h-9 w-9 place-items-center rounded-lg border transition " +
              (draft.icon === ic
                ? "border-primary bg-primary/15 text-primary"
                : "border-border text-muted-foreground")
            }
          >
            <NodeIcon name={ic} className="h-4 w-4" />
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={draft.staff_only}
          onChange={(e) => setDraft({ ...draft, staff_only: e.target.checked })}
        />
        Пишет только команда (темы создают админ и модераторы)
      </label>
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

function parseHelp(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(.*?)\s*[—–-]\s*(\S+)$/);
      const label = (m ? m[1] : "").trim();
      let url = (m ? m[2] : line).trim();
      if (url.startsWith("@")) url = `https://t.me/${url.slice(1)}`;
      else if (!/^https?:\/\//.test(url)) url = `https://${url}`;
      return { label: label || url.replace(/^https?:\/\//, ""), url };
    });
}

function helpToText(links: { label: string; url: string }[] | undefined) {
  return (links ?? []).map((l) => `${l.label} — ${l.url}`).join("\n");
}
