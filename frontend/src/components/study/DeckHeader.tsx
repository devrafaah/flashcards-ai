import { useState, type ReactNode } from "react";
import { Icon } from "../ui/icons";
import { Button } from "../ui/Button";
import { Eyebrow } from "../ui/Eyebrow";

interface DeckHeaderProps {
  title: string;
  onTitle: (value: string) => Promise<void>;
  count: number;
  pages: number;
  onExport: () => void;
  children: ReactNode;
}

export function DeckHeader({ title, onTitle, count, pages, onExport, children }: DeckHeaderProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (!draft?.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      await onTitle(draft.trim());
      setDraft(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao salvar o nome.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="motion-safe:animate-rise mb-12 flex flex-wrap items-start justify-between gap-6 max-sm:mb-8">
      <div className="flex min-w-0 flex-col gap-4">
        <Eyebrow>Baralho gerado</Eyebrow>
        <div className="flex items-center gap-2">
          {draft === null ? (
            <button type="button" aria-label={`Renomear baralho: ${title}`} onClick={() => setDraft(title)} className="flex items-center gap-2 text-left text-2xl font-extrabold">
              {title} <Icon.edit size={16} />
            </button>
          ) : (
          <input
            autoFocus
            disabled={saving}
            value={draft}
            onFocus={e => e.target.select()}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter") void save();
              if (e.key === "Escape") { setDraft(null); setError(""); }
            }}
            aria-label="Nome do baralho (editável)"
            spellCheck={false}
            className="min-w-[200px] border-b-[1.5px] border-transparent bg-transparent px-1 py-0.5 font-sans text-[28px] font-extrabold tracking-[-0.03em] text-ink transition-colors duration-300 ease-out hover:border-b-glass-border focus:border-b-accent-bright focus:outline-none max-sm:w-full max-sm:min-w-0 max-sm:text-2xl"
          />
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-sm text-ink-2">
            <Icon.hash size={15} className="text-ink-3" />
            {count} cards
          </span>
          <span className="h-1 w-1 rounded-full bg-ink-4" />
          <span className="inline-flex items-center gap-1.5 text-sm text-ink-2">
            <Icon.book size={15} className="text-ink-3" />
            {pages} páginas
          </span>
          <span className="h-1 w-1 rounded-full bg-ink-4" />
          <span className="inline-flex items-center gap-1.5 text-sm text-ink-2">
            <Icon.spark size={15} className="text-ink-3" />
            Gerado por IA
          </span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 max-sm:w-full [&>button]:max-sm:flex-1">
        {draft === null ? (
          <Button variant="glass" size="sm" icon={<Icon.edit size={16} />} onClick={() => setDraft(title)}>Editar</Button>
        ) : (
          <>
            <Button variant="primary" size="sm" disabled={saving || !draft.trim()} onClick={save}>
              {saving ? "Salvando…" : "Salvar"}
            </Button>
            <Button variant="glass" size="sm" disabled={saving} onClick={() => { setDraft(null); setError(""); }}>Cancelar</Button>
          </>
        )}
        <Button variant="glass" size="sm" icon={<Icon.download size={16} />} onClick={onExport}>
          Exportar
        </Button>
        {children}
      </div>
    </div>
  );
}
