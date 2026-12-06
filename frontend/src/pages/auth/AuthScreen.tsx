import { ArrowRight, Moon, Sun } from "@phosphor-icons/react";
import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { safeRedirect } from "../../auth/redirect";
import { useAuth } from "../../auth/useAuth";
import { FormErrors } from "../../components/FormErrors";
import { IconButton } from "../../components/IconButton";
import { PasswordInput } from "../../components/PasswordInput";
import { LogoMark } from "../../layout/Logo";
import { dur, gsap, useGSAP } from "../../lib/motion";
import { cleanEmail, cleanText } from "../../lib/sanitize";
import { useTheme } from "../../theme/ThemeContext";
import { useToast } from "../../toast/ToastContext";

type Mode = "login" | "register";

const COPY: Record<Mode, { title: string; submit: string; busy: string }> = {
  login: { title: "Olá, entre na sua conta", submit: "Entrar", busy: "Entrando..." },
  register: { title: "Bem-vindo, crie sua conta", submit: "Criar conta", busy: "Criando..." },
};

/** Login e cadastro na mesma tela editorial; a troca é inline. */
export function AuthScreen({ mode }: { mode: Mode }) {
  const { user, login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: unknown } | null)?.from;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      gsap.from(".auth__reveal", {
        y: 14,
        autoAlpha: 0,
        duration: dur(0.5),
        stagger: dur(0.06),
        ease: "power3.out",
        clearProps: "transform,opacity,visibility",
      });
    },
    { scope: cardRef, dependencies: [mode] },
  );

  if (user) return <Navigate to={safeRedirect(from, user.role)} replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const safeEmail = cleanEmail(email);
      const signedIn =
        mode === "login"
          ? await login({ email: safeEmail, password })
          : await register({ name: cleanText(name), email: safeEmail, password });
      const first = signedIn.name.split(" ")[0];
      toast.success(mode === "login" ? `Olá de novo, ${first}!` : `Conta criada. Bem-vindo, ${first}!`);
      navigate(safeRedirect(from, signedIn.role), { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const copy = COPY[mode];

  return (
    <div className="auth scroll-area">
      <Link to="/login" className="auth__logo" aria-label="e-lux">
        <LogoMark />
        <span>e-lux</span>
      </Link>

      <div className="auth__theme">
        <IconButton label={theme === "dark" ? "Usar tema claro" : "Usar tema escuro"} onClick={toggleTheme}>
          {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </IconButton>
      </div>

      <div ref={cardRef} className="auth__card">
        <h1 className="auth__title auth__reveal">{copy.title}</h1>

        <p className="auth__switch auth__reveal">
          <Link to="/login" replace state={location.state} aria-current={mode === "login" ? "page" : undefined}>
            Já tenho conta
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/register" replace state={location.state} aria-current={mode === "register" ? "page" : undefined}>
            Criar nova
          </Link>
        </p>

        <form className="auth__form auth__reveal" onSubmit={handleSubmit}>
          {mode === "register" && (
            <label className="field">
              <span className="field__label">Nome</span>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setName((v) => cleanText(v))}
                autoComplete="name"
                minLength={2}
                maxLength={100}
                required
              />
            </label>
          )}

          <label className="field">
            <span className="field__label">E-mail</span>
            <input
              className="input"
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setEmail((v) => cleanEmail(v))}
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>

          <PasswordInput
            label={mode === "register" ? "Senha (mínimo 8 caracteres)" : "Senha"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            minLength={mode === "register" ? 8 : 1}
            maxLength={128}
            required
          />

          <FormErrors error={error} />

          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
            {submitting ? copy.busy : copy.submit}
            {!submitting && <ArrowRight size={18} weight="bold" />}
          </button>
        </form>
      </div>
    </div>
  );
}
