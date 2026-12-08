import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Appbar, LogoutButton } from "../components/layout/Appbar";
import { Eyebrow } from "../components/ui/Eyebrow";
import { Button } from "../components/ui/Button";
import { Icon } from "../components/ui/icons";
import { StateCard, StateIcon, StateTitle, StateText, StateActions } from "../components/ui/StateCard";
import * as api from "../lib/api";
import type { DeckSummary } from "../types";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function DeckTile({ deck, due }: { deck: DeckSummary; due: number }) {
  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-lg border border-glass-border bg-glass-strong shadow-glass backdrop-blur-md">
      <Link to={`/decks/${deck.id}`} className="flex flex-1 flex-col gap-4 p-6 text-left transition-colors hover:bg-glass-hover focus-visible:outline-accent-bright">
      <div className="flex items-start justify-between gap-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-[rgba(129,140,248,0.3)] bg-accent-soft text-accent-bright">
          <Icon.layers size={18} />
        </span>
        <span className="text-xs text-ink-4">{formatDate(deck.createdAt)}</span>
      </div>
      <h3 className="text-lg font-semibold leading-snug text-ink line-clamp-2 break-words">{deck.titulo}</h3>
      <span className="inline-flex items-center gap-1.5 text-sm text-ink-2">
        <Icon.hash size={14} className="text-ink-3" />
        {deck._count.cards} cards
      </span>
      </Link>
      <footer className="border-t border-glass-border">
        {due > 0 ? (
          <Link to={`/revisar?deck=${encodeURIComponent(deck.id)}`} aria-label={`Revisar ${deck.titulo}, ${due} pendentes`} className="flex min-h-12 items-center justify-center gap-2 bg-accent-soft px-4 text-sm font-semibold text-ink hover:bg-glass-hover focus-visible:outline-accent-bright">
            <Icon.rotate size={16} /> Revisar ({due})
          </Link>
        ) : <span className="flex min-h-12 items-center justify-center text-sm text-ink-3">Revisão em dia</span>}
      </footer>
    </article>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const [decks, setDecks] = useState<DeckSummary[] | null>(null);
  const [dueByDeck, setDueByDeck] = useState<Record<string, number>>({});
  const [jobs, setJobs] = useState<api.DeckJob[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const [active, items, due] = await Promise.all([api.listarJobs(), api.listarDecks(), api.contarRevisoes()]);
        if (stopped) return;
        setDueByDeck(due.byDeck);
        setJobs(active);
        setDecks(items);
        timer = setTimeout(refresh, active.some(job => !job.error) ? 3000 : 60000);
      } catch { if (!stopped) setError(true); }
    }
    void refresh();
    return () => { stopped = true; clearTimeout(timer); };
  }, []);

  if (error) {
    return (
      <>
        <Appbar right={<LogoutButton />} />
        <div className="motion-safe:animate-screen-in flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <StateCard>
            <StateIcon variant="danger">
              <Icon.alert />
            </StateIcon>
            <StateTitle>Não foi possível carregar seus baralhos</StateTitle>
            <StateText>Verifique sua conexão com o servidor e tente novamente.</StateText>
            <StateActions>
              <Button variant="primary" icon={<Icon.refresh size={18} />} onClick={() => location.reload()}>
                Tentar novamente
              </Button>
            </StateActions>
          </StateCard>
        </div>
      </>
    );
  }

  if (decks === null) {
    return (
      <>
        <Appbar right={<LogoutButton />} />
        <div className="flex flex-1 items-center justify-center">
          <span className="spinner h-6 w-6 animate-spin rounded-full border-2 border-accent-soft border-t-accent-bright" />
        </div>
      </>
    );
  }

  if (decks.length === 0 && !jobs.length) {
    return (
      <>
        <Appbar right={<LogoutButton />} />
        <div className="motion-safe:animate-screen-in flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <StateCard>
            <StateIcon variant="accent">
              <Icon.inbox />
            </StateIcon>
            <StateTitle>Nenhum baralho ainda</StateTitle>
            <StateText>
              Envie um PDF e a IA cria seu primeiro baralho de flashcards em segundos. Seus baralhos aparecerão
              aqui.
            </StateText>
            <StateActions>
              <Button variant="primary" icon={<Icon.upload size={18} />} onClick={() => navigate("/upload")}>
                Enviar um PDF
              </Button>
            </StateActions>
          </StateCard>
        </div>
      </>
    );
  }

  return (
    <>
      <Appbar right={<LogoutButton />} />
      <div className="motion-safe:animate-screen-in mx-auto w-full max-w-[1180px] flex-1 px-[clamp(24px,5vw,64px)] pb-16 pt-[clamp(24px,4vw,48px)] max-sm:px-6 max-sm:pb-12 max-sm:pt-6">
        <div className="motion-safe:animate-rise mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>Seus baralhos</Eyebrow>
            <h1 className="mt-4 text-[28px] font-extrabold tracking-[-0.03em]">Continue de onde parou.</h1>
          </div>
          <Button variant="primary" icon={<Icon.upload size={18} />} onClick={() => navigate("/upload")}>
            Novo baralho
          </Button>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6 max-sm:grid-cols-[minmax(0,1fr)] max-sm:gap-4">
          {jobs.map(job => <Link key={job.id} to={`/upload?job=${job.id}`} className="rounded-lg border border-glass-border bg-glass p-6">
            <strong>{job.titulo}</strong>
            <p>{job.error || (job.total ? `${job.done} de ${job.total} trechos concluídos` : "Preparando documento…")}</p>
          </Link>)}
          {decks.map((deck, i) => (
            <div key={deck.id} className="motion-safe:animate-rise min-w-0" style={{ animationDelay: `${0.06 + i * 0.04}s` }}>
              <DeckTile deck={deck} due={dueByDeck[deck.id] ?? 0} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
