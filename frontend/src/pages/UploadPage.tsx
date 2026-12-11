import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Appbar, LogoutButton } from "../components/layout/Appbar";
import { Eyebrow } from "../components/ui/Eyebrow";
import { Button } from "../components/ui/Button";
import { SkeletonCard } from "../components/ui/SkeletonCard";
import { Dropzone } from "../components/forms/Dropzone";
import { StateCard, StateIcon, StateTitle, StateText, StateActions } from "../components/ui/StateCard";
import { Chip } from "../components/ui/Chip";
import { Icon } from "../components/ui/icons";
import * as api from "../lib/api";
import { ApiError } from "../lib/api";


function formatSize(bytes: number) {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

const STEPS = ["Analisando documento", "Extraindo conceitos-chave", "Estruturando flashcards"];

function ProcessingPanel({ id }: { id: string }) {
  const navigate = useNavigate();
  const [job, setJob] = useState<api.DeckJob>();
  const [notice, setNotice] = useState("");
  const [cancelando, setCancelando] = useState(false);
  const [cancelError, setCancelError] = useState("");
  async function cancelar() {
    setCancelando(true);
    setCancelError("");
    try {
      await api.cancelarJob(id);
      navigate("/", { replace: true });
    } catch (error) {
      setCancelError(error instanceof ApiError ? error.message : "Falha ao cancelar. Tente novamente.");
      setCancelando(false);
    }
  }
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const current = await api.obterJob(id);
        if (stopped) return;
        setJob(current);
        setNotice("");
        if (current.deckId) { navigate(`/decks/${current.deckId}`, { replace: true }); return; }
        if (current.error) return;
      } catch (error) {
        if (stopped) return;
        if (error instanceof ApiError && error.status === 404) { setNotice(error.message); return; }
        setNotice("Não foi possível consultar o progresso. Tentando novamente…");
      }
      timer = setTimeout(poll, 2000);
    }
    void poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [id, navigate]);
  if (notice || job?.error) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 py-16 text-center">
        <p role="status">{notice || job?.error}</p>
        <Button variant="glass" onClick={() => navigate("/")}>Voltar aos meus baralhos</Button>
        <Link to="/upload">Enviar outro PDF</Link>
      </div>
    );
  }
  const active = job?.stage === "saving" ? 2 : job?.stage === "generating" ? 1 : 0;
  const fileName = job?.arquivo ?? "seu PDF";
  return (
    <div className="motion-safe:animate-screen-in flex flex-1 flex-col pt-12">
      <div className="flex w-full flex-col items-center">
        <Eyebrow icon={<Icon.spark />}>Processando com IA</Eyebrow>
        <div className="mt-6 inline-flex items-center gap-4 text-left text-sm font-semibold text-ink-2">
          <span className="spinner h-[18px] w-[18px] shrink-0 animate-spin rounded-full border-2 border-accent-soft border-t-accent-bright" />
          <span className="text-pretty">
            Analisando <b className="font-semibold text-ink">{fileName}</b>{" "}
            <span className="text-ink-3">e estruturando flashcards…</span>
          </span>
        </div>

        <div className="mt-8 flex w-full max-w-[420px] flex-col gap-2" role="list">
          {STEPS.map((label, i) => {
            const state = i < active ? "done" : i === active ? "active" : "pending";
            return (
              <div
                key={label}
                role="listitem"
                aria-current={state === "active" ? "step" : undefined}
                className={`flex items-center gap-4 rounded-md border border-transparent px-6 py-4 text-sm font-medium transition-all duration-500 ease-out ${
                  state === "active"
                    ? "border-glass-border bg-glass text-ink"
                    : state === "done"
                      ? "text-ink-2"
                      : "text-ink-3"
                }`}
              >
                <span
                  className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border-[1.5px] transition-all duration-500 ease-out [&_svg]:h-3 [&_svg]:w-3 ${
                    state === "done"
                      ? "border-success bg-success text-[#06281C]"
                      : state === "active"
                        ? "border-accent-bright shadow-[0_0_0_4px_rgba(99,102,241,0.16)]"
                        : "border-glass-border"
                  }`}
                >
                  {state === "done" ? <Icon.check /> : null}
                </span>
                <span className="flex-1">{label}</span>
                {state === "active" ? (
                  <span className="step-spinner h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-accent-soft border-t-accent-bright" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mx-auto mt-16 grid w-full max-w-[980px] grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6 max-md:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <p className="mt-8 text-center text-sm text-ink-3">
        Você pode aguardar aqui ou voltar depois. Seu baralho continuará sendo preparado.
      </p>
      <div className="mt-4 flex justify-center"><Button variant="glass" onClick={() => navigate("/")}>Voltar aos meus baralhos</Button></div>
      {job?.stage !== "saving" && <div className="mt-2 text-center">
        <Button variant="ghost" disabled={cancelando} onClick={cancelar}>{cancelando ? "Cancelando…" : "Cancelar geração"}</Button>
        {cancelError && <p role="alert">{cancelError}</p>}
      </div>}
    </div>
  );
}

export function UploadPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const jobId = params.get("job");
  const [partial, setPartial] = useState(false);
  const [start, setStart] = useState("1");
  const [end, setEnd] = useState("");
  const tooManyPages = partial && Number(end) - Number(start) + 1 > 50;
  const invalidRange = tooManyPages || (partial && (!Number.isSafeInteger(Number(start)) || !Number.isSafeInteger(Number(end)) || Number(start) < 1 || Number(end) < Number(start)));
  const submittingRef = useRef(false);

  const generate = async () => {
    if (!file || invalidRange || submittingRef.current) return;
    submittingRef.current = true;
    setStatus("submitting");
    try {
      const job = await api.iniciarDeck(file, partial ? { start: Number(start), end: Number(end) } : undefined);
      setParams({ job: job.id }, { replace: true });
      submittingRef.current = false;
      setStatus("idle");
      setFile(null);
    } catch (err) {
      submittingRef.current = false;
      setStatus("error");
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : "O arquivo pode estar protegido, ser apenas imagem (sem texto selecionável) ou ter excedido 50 MB."
      );
    }
  };

  if (jobId || status === "submitting") {
    return (
      <>
        <Appbar right={<LogoutButton />} />
        <div className="mx-auto w-full max-w-[1180px] flex-1 px-[clamp(24px,5vw,64px)] pb-16 max-sm:px-6">
          {jobId ? <ProcessingPanel key={jobId} id={jobId} /> : <p role="status">Enviando PDF…</p>}
        </div>
      </>
    );
  }

  if (status === "error") {
    return (
      <>
        <Appbar right={<LogoutButton />} />
        <div className="motion-safe:animate-screen-in flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <StateCard>
            <StateIcon variant="danger">
              <Icon.alert />
            </StateIcon>
            <StateTitle>Não conseguimos ler esse PDF</StateTitle>
            <StateText>{errorMsg} Nada se perdeu — tente outro arquivo ou envie novamente.</StateText>
            <div className="flex flex-wrap justify-center gap-2">
              <Chip icon={<Icon.file />}>PDF com texto</Chip>
              <Chip>até 50 MB</Chip>
            </div>
            <StateActions>
              <Button
                variant="primary"
                icon={<Icon.refresh size={18} />}
                onClick={() => {
                  setFile(null);
                  setStatus("idle");
                }}
              >
                Tentar novamente
              </Button>
              <Button variant="ghost" onClick={() => navigate("/")}>
                Voltar ao início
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
      <div className="motion-safe:animate-screen-in flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        <span className="motion-safe:animate-rise" style={{ animationDelay: ".02s" }}>
          <Eyebrow>Flashcards AI · estude com foco</Eyebrow>
        </span>
        <h1
          className="motion-safe:animate-rise mt-6 max-w-[16ch] text-display font-extrabold"
          style={{ animationDelay: ".08s" }}
        >
          Transforme qualquer PDF em flashcards.
        </h1>
        <p className="motion-safe:animate-rise mt-4 max-w-[54ch] text-[1.0625rem] text-ink-2 max-sm:text-[1rem]" style={{ animationDelay: ".14s" }}>
          A IA lê o documento, extrai os conceitos-chave e estrutura um baralho pronto para revisão — você só
          estuda.
        </p>

        <p className="mt-3 text-sm text-ink-2">Até 10 gerações por dia e 50 páginas por geração. Para PDFs maiores, escolha um intervalo.</p>
        <div className="motion-safe:animate-rise mt-8 flex w-full justify-center" style={{ animationDelay: ".2s" }}>
          {!file ? (
            <Dropzone onFile={(selected) => {
              if (selected.size > 50_000_000) {
                setErrorMsg("O PDF excede o limite de 50 MB.");
                setStatus("error");
                return;
              }
              setFile(selected);
            }} />
          ) : (
            <section aria-label="Configuração do PDF" className="w-full max-w-[640px] rounded-lg border border-glass-border bg-glass p-5 text-left shadow-glass-lg backdrop-blur-lg sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-glass-border pb-5">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-accent-soft text-accent-bright">
                    <Icon.file size={21} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink" title={file.name}>{file.name}</p>
                    <p className="mt-1 text-xs text-ink-2">{formatSize(file.size)}</p>
                  </div>
                </div>
                <Button variant="glass" size="sm" icon={<Icon.refresh size={15} />} onClick={() => setFile(null)}>
                  Trocar arquivo
                </Button>
              </div>
              <fieldset className="mt-5 min-w-0">
                <legend className="mb-3 text-sm font-semibold text-ink">Páginas para estudar</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {["Documento inteiro", "Escolher intervalo"].map((label, i) => (
                    <label key={label} className="cursor-pointer">
                      <input className="peer sr-only" type="radio" name="page-selection" checked={partial === (i === 1)} onChange={() => setPartial(i === 1)} />
                      <span className="flex min-h-11 items-center gap-3 rounded-md border border-glass-border px-4 py-3 text-sm font-medium text-ink-2 transition-colors hover:bg-glass-hover peer-checked:border-accent-bright peer-checked:bg-accent-soft peer-checked:text-ink peer-focus-visible:shadow-focus-ring">
                        <span aria-hidden="true" className="grid h-4 w-4 place-items-center rounded-full border border-current">
                          {partial === (i === 1) && <span className="h-2 w-2 rounded-full bg-accent-bright" />}
                        </span>
                        {label}
                      </span>
                    </label>
                  ))}
                </div>
                {partial && (
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-ink-2">
                    <label>Página inicial
                      <input className="mt-2 block w-full rounded-md border border-glass-border bg-glass px-3 py-2 text-ink focus:border-accent-bright" type="number" min="1" value={start} onChange={e => setStart(e.target.value)} />
                    </label>
                    <label>Página final
                      <input className="mt-2 block w-full rounded-md border border-glass-border bg-glass px-3 py-2 text-ink focus:border-accent-bright" type="number" min={Number(start) || 1} value={end} onChange={e => setEnd(e.target.value)} />
                    </label>
                    {invalidRange && end && <p role="alert" className="col-span-2 text-danger">{tooManyPages ? "Selecione no máximo 50 páginas." : "Informe páginas inteiras a partir de 1, em ordem crescente."}</p>}
                  </div>
                )}
              </fieldset>
            </section>
          )}
        </div>

        <div
          className="motion-safe:animate-rise mt-12 flex flex-wrap justify-center gap-4 max-sm:w-full max-sm:flex-col"
          style={{ animationDelay: ".26s" }}
        >
          <Button variant="primary" icon={<Icon.spark size={18} />} disabled={!file || invalidRange} onClick={generate}>
            Gerar flashcards
          </Button>
          <Button variant="ghost" onClick={() => navigate("/")}>
            Voltar para meus decks
          </Button>
        </div>
      </div>
    </>
  );
}
