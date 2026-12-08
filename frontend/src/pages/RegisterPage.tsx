import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { ApiError } from "../lib/api";
import { AuthShell } from "../components/auth/AuthShell";
import { TextField } from "../components/forms/TextField";
import { PasswordField } from "../components/forms/PasswordField";
import { Button } from "../components/ui/Button";
import { Icon } from "../components/ui/icons";

export function RegisterPage() {
  const { registrar } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (senha.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setLoading(true);
    try {
      await registrar(email, senha);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível criar a conta. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="signup">
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-5">
        <TextField
          id="email"
          label="E-mail"
          type="email"
          pattern=".+@.+[.].+"
          title="Informe um e-mail válido, como voce@exemplo.com."
          autoComplete="email"
          placeholder="voce@exemplo.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordField
          id="senha"
          label="Senha"
          autoComplete="new-password"
          placeholder="Mínimo de 6 caracteres"
          required
          minLength={6}
          meter
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        {error ? (
          <p role="alert" className="flex items-center gap-2 text-sm text-danger [&_svg]:h-4 [&_svg]:w-4">
            <Icon.alert /> {error}
          </p>
        ) : null}
        <Button
          type="submit"
          variant="primary"
          disabled={loading}
          icon={loading ? undefined : <Icon.spark />}
          className="mt-2 w-full"
        >
          {loading ? "Verificando…" : "Criar conta"}
        </Button>
      </form>
    </AuthShell>
  );
}
