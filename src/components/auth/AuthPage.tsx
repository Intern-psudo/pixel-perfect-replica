import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Eye, EyeOff, CalendarCheck, Check, Info, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/components/layout/AppShell";
import { validateAuth, type AuthMode } from "@/lib/auth-validation";
export function CaliosLogo() {
  return (
    <Link to="/" className="brand" aria-label="Calios home">
      <span className="brand-mark">
        <CalendarCheck strokeWidth={1.8} />
      </span>
      <span>Calios</span>
    </Link>
  );
}
function ProviderLogo({ provider }: { provider: "Google" | "Apple" | "Microsoft" }) {
  if (provider === "Google")
    return (
      <span className="provider-logo google-logo" aria-hidden="true">
        G
      </span>
    );
  if (provider === "Microsoft")
    return (
      <svg className="provider-logo" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M1 1h8v8H1zM11 1h8v8h-8zM1 11h8v8H1zM11 11h8v8h-8z" fill="currentColor" />
      </svg>
    );
  return (
    <svg className="provider-logo" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M16.4 4c.9-1.1.8-2.3.8-2.7-1.1.1-2.5.8-3.2 1.7-.8.9-1.1 2-.9 2.5 1.2.1 2.4-.6 3.3-1.5ZM20.1 17.4c-.5 1.2-.8 1.8-1.5 2.9-.9 1.4-2.2 3.2-3.8 3.2-1.4 0-1.8-.9-3.7-.9-1.8 0-2.3.9-3.7.9-1.6 0-2.8-1.6-3.7-3C1.2 16.6.7 12 2.3 9.6c1.2-1.8 3.1-2.8 4.9-2.8 1.5 0 2.5 1 3.7 1 1.1 0 2.9-1.1 4.8-.9 1.6.1 2.8.8 3.6 1.9-3.2 1.8-2.7 6.3.8 8.6Z"
      />
    </svg>
  );
}
function AuthIllustration({ explore }: { explore: () => void }) {
  return (
    <aside className="auth-illustration" aria-label="Calendar and tasks illustration">
      <div className="auth-art" aria-hidden="true">
        <div className="art-calendar">
          <div className="art-calendar-header">
            <span className="brand-mark">
              <CalendarCheck />
            </span>
            <strong>A week in balance</strong>
            <span className="art-pill">Week</span>
          </div>
          <div className="art-grid">
            {["MON", "TUE", "WED", "THU", "FRI"].map((d, i) => (
              <div className="art-day" key={d}>
                <span>{d}</span>
                <strong>{14 + i}</strong>
                <div className={`art-event category-${i % 2 ? "personal" : "work"}`}>
                  <span>
                    {
                      [
                        "Team planning",
                        "Yoga class",
                        "Design review",
                        "Coffee with Alex",
                        "Focus time",
                      ][i]
                    }
                  </span>
                  <small>{i % 2 ? "8:00 AM" : "10:00 AM"}</small>
                </div>
                {i === 1 && (
                  <div className="art-event category-work">
                    <span>Project sync</span>
                    <small>2:00 PM</small>
                  </div>
                )}
                {i === 3 && (
                  <div className="art-event category-other">
                    <span>UX workshop</span>
                    <small>3:00 PM</small>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="art-tasks">
          <span className="art-eyebrow">TODAY'S TASKS</span>
          <div>
            <span className="art-check done">
              <Check />
            </span>
            <s>Send the proposal</s>
          </div>
          <div>
            <span className="art-check" />
            <span>Review design feedback</span>
          </div>
          <div>
            <span className="art-check" />
            <span>Make time for a walk</span>
          </div>
        </div>
        <div className="art-progress">
          <span className="art-progress-ring">
            <Check />
          </span>
          <div>
            <strong>A little progress, every day.</strong>
            <small>4 of 6 tasks complete</small>
          </div>
        </div>
      </div>
      <div className="auth-illustration-copy">
        <h2>Everything in sync.</h2>
        <p>Your calendar, tasks, and plans — all in one place.</p>
        <Button onClick={explore}>
          Explore Demo <ArrowRight />
        </Button>
      </div>
    </aside>
  );
}
const copy = {
  signin: {
    title: "Your plans are waiting.",
    subtitle: "Pick up where you left off and make today count.",
    submit: "Sign In",
  },
  signup: {
    title: "Make space for what matters.",
    subtitle: "Bring your plans, tasks, and ideas together with Calios.",
    submit: "Sign Up",
  },
  forgot: {
    title: "Let's get you back on track.",
    subtitle: "Enter your email to continue.",
    submit: "Send Reset Link",
  },
};
export function AuthPage({ mode }: { mode: AuthMode }) {
  const { explore, dark, setDark } = useWorkspace();
  const [fields, setFields] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    consent: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [visible, setVisible] = useState(false);
  const [info, setInfo] = useState("");
  const [pending, setPending] = useState(false);
  const text = copy[mode];
  const input = (
    key: "name" | "email" | "password" | "confirm",
    label: string,
    type: string,
    placeholder: string,
  ) => (
    <label className="form-field auth-field" key={key}>
      <span className="flex items-center justify-between">
        {label}
        {key === "password" && mode === "signin" && (
          <Link to="/forgot-password" className="auth-link text-xs">
            Forgot password?
          </Link>
        )}
      </span>
      <span className="relative">
        <input
          name={key}
          aria-label={label}
          type={type === "password" && visible ? "text" : type}
          value={fields[key]}
          autoComplete={
            key === "confirm" || (key === "password" && mode === "signup")
              ? "new-password"
              : key === "password"
                ? "current-password"
                : key === "name"
                  ? "name"
                  : "email"
          }
          placeholder={placeholder}
          aria-invalid={!!errors[key]}
          aria-describedby={errors[key] ? `error-${key}` : undefined}
          onChange={(e) => {
            setFields((p) => ({ ...p, [key]: e.target.value }));
            setErrors((p) => ({ ...p, [key]: "" }));
          }}
        />
        {type === "password" && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="password-eye"
            aria-label={visible ? "Hide passwords" : "Show passwords"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        )}
      </span>
      {errors[key] && (
        <span id={`error-${key}`} className="form-error">
          {errors[key]}
        </span>
      )}
    </label>
  );
  return (
    <div className="auth-page">
      <Button
        variant="ghost"
        size="icon"
        className="auth-theme"
        aria-label={dark ? "Use light theme" : "Use dark theme"}
        onClick={() => setDark(!dark)}
      >
        {dark ? <Sun /> : <Moon />}
      </Button>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <CaliosLogo />
          <div className="auth-title">
            <h1>{text.title}</h1>
            <p>{text.subtitle}</p>
          </div>
          {mode !== "forgot" && (
            <>
              <div className="oauth-buttons">
                {(["Google", "Apple", "Microsoft"] as const).map((provider) => (
                  <Button
                    key={provider}
                    variant="outline"
                    onClick={() =>
                      setInfo(
                        "Social sign-in isn't available yet. Explore the demo to experience Calios.",
                      )
                    }
                  >
                    <ProviderLogo provider={provider} />
                    Continue with {provider}
                  </Button>
                ))}
              </div>
              <div className="auth-divider">
                <span>Or continue with email</span>
              </div>
            </>
          )}
          <form
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              if (pending) return;
              const next = validateAuth(mode, fields);
              setErrors(next);
              if (Object.keys(next).length) return;
              setPending(true);
              await new Promise((resolve) => setTimeout(resolve, 150));
              setInfo(
                mode === "forgot"
                  ? "Password reset isn't connected yet. No email has been sent. Explore the demo to experience Calios."
                  : "Authentication isn't connected yet. Explore the demo to experience Calios.",
              );
              setPending(false);
            }}
            className="auth-form"
          >
            {mode === "signup" && input("name", "Full Name", "text", "Your full name")}
            {input("email", "Email", "email", "you@example.com")}
            {mode !== "forgot" &&
              input("password", "Password", "password", "At least 8 characters")}
            {mode === "signup" && (
              <>
                {input("confirm", "Confirm Password", "password", "Repeat your password")}
                <label className="auth-consent">
                  <input
                    type="checkbox"
                    checked={fields.consent}
                    onChange={(e) => setFields((p) => ({ ...p, consent: e.target.checked }))}
                  />{" "}
                  <span>
                    I agree to the{" "}
                    <Link to="/terms" className="auth-link">
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link to="/privacy" className="auth-link">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
                {errors["consent"] && <p className="form-error">{errors["consent"]}</p>}
              </>
            )}
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? "Checking…" : text.submit}
              <ArrowRight />
            </Button>
          </form>
          {info && (
            <div role="status" className="auth-info">
              <Info />
              <div>
                <p>{info}</p>
                <Button variant="link" onClick={() => explore()}>
                  Explore Demo <ArrowRight />
                </Button>
              </div>
            </div>
          )}
          <p className="auth-bottom">
            {mode === "signin" ? (
              <>
                New to Calios?{" "}
                <Link className="auth-link" to="/signup">
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <Link className="auth-link" to="/signin">
                  Sign In
                </Link>
              </>
            )}
          </p>
          <Button variant="link" className="auth-mobile-demo" onClick={() => explore()}>
            Explore Demo <ArrowRight />
          </Button>
          <p className="auth-unconnected">
            Authentication is not connected. Demo changes are temporary.
          </p>
        </div>
      </section>
      <AuthIllustration explore={() => explore()} />
    </div>
  );
}
export function AccessScreen({ restricted = false }: { restricted?: boolean }) {
  const { explore, demo } = useWorkspace();
  return (
    <section className="access-screen">
      <CaliosLogo />
      <Info className="access-icon" />
      <h1>{restricted ? "One tab at a time." : "Your workspace awaits."}</h1>
      <p>
        {restricted
          ? "Demo Mode is already open in another tab. Please return to your existing Calios tab to continue."
          : "Sign in or explore the demo to open this workspace."}
      </p>
      {demo.error && <p className="form-error">{demo.error}</p>}
      <div className="flex gap-3">
        <Button asChild variant={restricted ? "default" : "outline"}>
          <Link to="/signin">{restricted ? "Go to Sign In" : "Sign In"}</Link>
        </Button>
        {!restricted && (
          <Button onClick={() => explore(true)}>
            Explore Demo <ArrowRight />
          </Button>
        )}
      </div>
    </section>
  );
}
