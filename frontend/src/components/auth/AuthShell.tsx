import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Eyebrow } from "../ui/Eyebrow";

const COPY = {
  login: {
    eyebrow: "Entrar na sua conta",
    title: "Bem-vindo de volta.",
    sub: "Seus baralhos e seu progresso continuam exatamente onde você parou.",
  },
  signup: {
    eyebrow: "Criar conta gratuita",
    title: "Comece a estudar hoje.",
    sub: "Envie um PDF e a IA monta seu primeiro baralho em segundos.",
  },
};

const tab =
  "flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 ease-out focus-visible:outline-none focus-visible:shadow-focus-ring";

export function AuthShell({ mode, children }: { mode: "login" | "signup"; children: ReactNode }) {
  const isLogin = mode === "login";
  const copy = COPY[mode];

  return (
    <div className="motion-safe:animate-screen-in flex flex-1 items-center justify-center px-6 py-12">
      <section className="motion-safe:animate-rise flex w-full max-w-[440px] flex-col rounded-lg border border-glass-border bg-glass p-8 shadow-glass-lg backdrop-blur-lg max-sm:p-6">
        <Eyebrow>{copy.eyebrow}</Eyebrow>
        <h1 className="mt-6 text-[28px] font-extrabold tracking-[-0.03em]">{copy.title}</h1>
        <p className="mt-3 text-ink-2">{copy.sub}</p>

        <div
          role="tablist"
          aria-label="Login ou cadastro"
          className="mt-6 flex gap-1 rounded-full border border-glass-border bg-white/5 p-1"
        >
          <Link
            to="/login"
            role="tab"
            aria-selected={isLogin}
            className={`${tab} text-center ${isLogin ? "bg-accent text-white shadow-accent-glow" : "text-ink-3 hover:text-ink"}`}
          >
            Entrar
          </Link>
          <Link
            to="/register"
            role="tab"
            aria-selected={!isLogin}
            className={`${tab} text-center ${!isLogin ? "bg-accent text-white shadow-accent-glow" : "text-ink-3 hover:text-ink"}`}
          >
            Cadastrar
          </Link>
        </div>

        {children}

        <p className="mt-6 text-center text-sm text-ink-2">
          {isLogin ? "Ainda não tem conta? " : "Já tem uma conta? "}
          <Link to={isLogin ? "/register" : "/login"} className="font-semibold text-accent-bright hover:underline">
            {isLogin ? "Criar agora" : "Entrar"}
          </Link>
        </p>
      </section>
    </div>
  );
}
