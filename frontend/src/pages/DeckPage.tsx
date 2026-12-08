import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Appbar, LogoutButton, IconLinkButton } from "../components/layout/Appbar";
import { DeckHeader } from "../components/study/DeckHeader";
import { Chip, ChipRow } from "../components/ui/Chip";
import { Button } from "../components/ui/Button";
import { Flashcard } from "../components/study/Flashcard";
import { StateCard, StateIcon, StateTitle, StateText, StateActions } from "../components/ui/StateCard";
import { Icon } from "../components/ui/icons";
import * as api from "../lib/api";
import type { Deck } from "../types";

function exportarDeck(deck: Deck) {
  const linhas = deck.cards.map(
    (c, i) => `${i + 1}. Pergunta: ${c.pergunta}\n   Resposta: ${c.resposta}\n   Página: ${c.pagina}\n`
  );
  const conteudo = `${deck.titulo}\n${"=".repeat(deck.titulo.length)}\n\n${linhas.join("\n")}`;
  const blob = new Blob([conteudo], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${deck.titulo.replace(/[^\w-]+/g, "_")}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export function DeckPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [dueCount, setDueCount] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    let stopped = false;
    setDueCount(null);
    Promise.all([api.obterDeck(id), api.contarRevisoes(id)])
      .then(([d, due]) => {
        if (stopped) return;
        setDueCount(due.count);
        setDeck(d);
      })
      .catch(() => { if (!stopped) setNotFound(true); });
    return () => { stopped = true; };
  }, [id]);

  if (notFound) {
    return (
      <>
        <Appbar right={<LogoutButton />} />
        <div className="motion-safe:animate-screen-in flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <StateCard>
            <StateIcon variant="danger">
              <Icon.alert />
            </StateIcon>
            <StateTitle>Baralho não encontrado</StateTitle>
            <StateText>Ele pode ter sido removido ou você não tem acesso a ele.</StateText>
            <StateActions>
              <Button variant="primary" icon={<Icon.layers size={18} />} onClick={() => navigate("/")}>
                Voltar aos baralhos
              </Button>
            </StateActions>
          </StateCard>
        </div>
      </>
    );
  }

  if (!deck || dueCount === null) {
    return (
      <>
        <Appbar right={<LogoutButton />} />
        <div className="flex flex-1 items-center justify-center">
          <span className="spinner h-6 w-6 animate-spin rounded-full border-2 border-accent-soft border-t-accent-bright" />
        </div>
      </>
    );
  }

  const pages = deck.cards.reduce((max, c) => Math.max(max, c.pagina), 0);
  const minutos = Math.ceil(deck.cards.length * 0.6);

  return (
    <>
      <Appbar
        right={
          <>
            <IconLinkButton to="/" label="Meus baralhos">
              <Icon.layers />
            </IconLinkButton>
            <LogoutButton />
          </>
        }
      />
      <div className="motion-safe:animate-screen-in mx-auto w-full max-w-[1180px] flex-1 px-[clamp(24px,5vw,64px)] pb-16 pt-[clamp(24px,4vw,48px)] max-sm:px-6 max-sm:pb-12 max-sm:pt-6">
        <DeckHeader
          key={deck.id}
          title={deck.titulo}
          onTitle={async (value) => {
            const { titulo } = await api.renomearDeck(deck.id, value);
            setDeck(current => current?.id === deck.id ? { ...current, titulo } : current);
          }}
          count={deck.cards.length}
          pages={pages}
          onExport={() => exportarDeck(deck)}
        >
          <Button variant="glass" size="sm" disabled={deleting} onClick={async () => {
            if (!window.confirm(`Excluir “${deck.titulo}” e todos os seus cartões? Esta ação é permanente.`)) return;
            setDeleting(true);
            try {
              await api.excluirDeck(deck.id);
              navigate("/", { replace: true });
            } catch {
              setDeleting(false);
              setDeleteError("Não foi possível excluir o baralho. Tente novamente.");
            }
          }}>{deleting ? "Excluindo…" : "Excluir baralho"}</Button>
          {deleteError && <p role="alert">{deleteError}</p>}
        </DeckHeader>

        <div
          className="motion-safe:animate-rise mb-10 flex flex-wrap items-center justify-between gap-6"
          style={{ animationDelay: ".06s" }}
        >
          <ChipRow>
            <Chip icon={<Icon.checkCircle />}>Revisado pela IA</Chip>
            <Chip icon={<Icon.clock />}>~{minutos} min de estudo</Chip>
          </ChipRow>
          <Button
            variant="primary"
            icon={<Icon.play size={18} />}
            className="max-sm:w-full"
            onClick={() => navigate(dueCount ? `/revisar?deck=${encodeURIComponent(deck.id)}` : `/decks/${deck.id}/study`)}
          >
            {dueCount ? `Revisar pendentes (${dueCount})` : "Iniciar estudo"}
          </Button>
          {dueCount > 0 && <p className="w-full text-sm text-ink-2">Conclua as revisões pendentes para iniciar o estudo completo deste baralho.</p>}
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6 max-md:grid-cols-[repeat(auto-fill,minmax(260px,1fr))] max-sm:grid-cols-1 max-sm:gap-4">
          {deck.cards.map((c, i) => (
            <div key={c.id} className="motion-safe:animate-rise" style={{ animationDelay: `${0.08 + i * 0.04}s` }}>
              <Flashcard card={c} index={i} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
