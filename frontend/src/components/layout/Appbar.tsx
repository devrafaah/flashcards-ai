import { LogOut } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import { Button } from "../ui/Button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { Icon } from "../ui/icons";

const iconBtn =
  "grid h-10 w-10 place-items-center rounded-full bg-glass border border-glass-border text-ink-2 backdrop-blur-sm transition-all duration-300 ease-out hover:bg-glass-hover hover:text-ink hover:border-glass-bright focus-visible:outline-none focus-visible:shadow-focus-ring [&_svg]:w-[18px] [&_svg]:h-[18px]";

export function Appbar({ right }: { right?: ReactNode }) {
  const navigate = useNavigate();

  return (
    <header className="relative z-[5] flex items-center justify-between gap-6 px-[clamp(24px,5vw,64px)] py-6 max-sm:px-6 max-sm:py-4">
      <div
        className="flex cursor-pointer items-center gap-4"
        role="button"
        tabIndex={0}
        aria-label="Flashcards AI — início"
        onClick={() => navigate("/")}
        onKeyDown={(e) => {
          if (e.key === "Enter") navigate("/");
        }}
      >
        <span
          className="grid h-[38px] w-[38px] place-items-center rounded-[11px] text-white max-sm:h-[34px] max-sm:w-[34px]"
          style={{
            background: "#818CF8",
            boxShadow: "0 6px 18px rgba(129,140,248,0.45), inset 0 1px 0 rgba(255,255,255,0.14)",
          }}
        >
          <Icon.brain size={20} />
        </span>
        <span className="text-[1rem] font-bold tracking-[-0.02em] text-accent-bright">Flashcards AI</span>
      </div>

      <div className="flex items-center gap-2">{right}</div>
    </header>
  );
}

export function LogoutButton() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button className={iconBtn} title="Sair" aria-label="Sair da conta" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        <LogOut strokeWidth={1.8} />
      </button>
      <dialog ref={dialog} aria-labelledby={titleId}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-glass-border bg-[#191925] p-6 text-center text-ink shadow-glass-lg backdrop:bg-black/65 backdrop:backdrop-blur-sm">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent-soft text-accent-bright">
          <LogOut size={22} aria-hidden="true" />
        </span>
        <h2 id={titleId} className="mt-4 text-xl font-bold">Deseja sair da sua conta?</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => dialog.current?.close()}>Continuar aqui</Button>
          <Button variant="primary" onClick={() => {
            dialog.current?.close();
            logout();
            navigate("/login");
          }}>Sair</Button>
        </div>
      </dialog>
    </>
  );
}

export function IconLinkButton({
  to,
  label,
  children,
}: {
  to: string;
  label: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <button className={iconBtn} title={label} aria-label={label} onClick={() => navigate(to)}>
      {children}
    </button>
  );
}
