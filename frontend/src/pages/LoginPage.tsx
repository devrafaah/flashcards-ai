import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { ApiError } from "../lib/api";
import { AuthShell } from "../components/auth/AuthShell";
import { TextField } from "../components/forms/TextField";
import { PasswordField } from "../components/forms/PasswordField";
import { Button } from "../components/ui/Button";
import { Icon } from "../components/ui/icons";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, senha);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível entrar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="login">
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-5">
        <TextField
          id="email"
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordField
          id="senha"
          label="Senha"
          autoComplete="current-password"
          placeholder="Sua senha"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          aside={
            <a
              href="#recuperar"
              onClick={(e) => e.preventDefault()}
              className="text-xs font-medium normal-case tracking-normal text-accent-bright hover:underline"
            >
              Esqueci minha senha
            </a>
          }
        />
        {error ? (
          <p className="flex items-center gap-2 text-sm text-danger [&_svg]:h-4 [&_svg]:w-4">
            <Icon.alert /> {error}
          </p>
        ) : null}
        <Button
          type="submit"
          variant="primary"
          disabled={loading}
          icon={loading ? undefined : <Icon.play />}
          className="mt-2 w-full"
        >
          {loading ? "Verificando…" : "Entrar"}
        </Button>
      </form>
    </AuthShell>
  );
}
