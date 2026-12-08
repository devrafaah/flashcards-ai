import { useState, type InputHTMLAttributes, type ReactNode } from "react";

interface PasswordFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  aside?: ReactNode;
  meter?: boolean;
}

export function PasswordField({ label, id, aside, meter, className = "", value, ...props }: PasswordFieldProps) {
  const [show, setShow] = useState(false);
  const length = typeof value === "string" ? value.length : 0;
  const strength = Math.min(3, Math.floor(length / 4));

  return (
    <div className="flex flex-col gap-2 text-left">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-3">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          className={`w-full rounded-md border border-glass-border bg-white/5 py-3 pl-4 pr-24 text-sm text-ink outline-none transition-colors duration-300 ease-out placeholder:text-ink-4 focus:border-accent-bright focus:shadow-focus-ring ${className}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Ocultar senha" : "Mostrar senha"}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-xs font-semibold text-ink-3 transition-colors hover:bg-glass hover:text-ink focus-visible:outline-none focus-visible:shadow-focus-ring"
        >
          {show ? "Ocultar" : "Mostrar"}
        </button>
      </div>
      {meter && length > 0 ? (
        <span className="flex gap-1" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i < strength ? "bg-accent-bright" : "bg-white/10"}`}
            />
          ))}
        </span>
      ) : null}
    </div>
  );
}
