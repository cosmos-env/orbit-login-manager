import { Show, createSignal, onCleanup, onMount } from "solid-js";
import { BlackHole } from "./BlackHole";

export interface OrbitCredentials {
  username: string;
  password: string;
}

export interface OrbitLoginManagerProps {
  hostname?: string;
  user?: string;
  passwordRequired?: boolean;
  verify?: (credentials: OrbitCredentials) => boolean | Promise<boolean>;
  onLogin?: (credentials: OrbitCredentials) => void;
  onPowerOff?: () => void;
  version?: string;
}

const MARK = String.raw`        .-~~~-.
     .'  .-.  '.
    /   (   )   \
   |     '-'     |
    \           /
     '.       .'
       '-...-'`;

export function OrbitLoginManager(props: OrbitLoginManagerProps) {
  const [username, setUsername] = createSignal(props.user ?? "cosmos");
  const [password, setPassword] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [caps, setCaps] = createSignal(false);

  let userInput: HTMLInputElement | undefined;
  let passInput: HTMLInputElement | undefined;

  const focus = (): void => {
    if (passwordRequired()) passInput?.focus();
    else userInput?.focus();
  };

  const passwordRequired = (): boolean => props.passwordRequired ?? false;

  const submit = async (event?: SubmitEvent): Promise<void> => {
    event?.preventDefault();
    if (busy()) return;
    const credentials = { username: username().trim(), password: password() };
    if (!credentials.username) {
      setError("login: username required");
      userInput?.focus();
      return;
    }
    if (passwordRequired() && !credentials.password) {
      setError("password required");
      passInput?.focus();
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const accepted = props.verify ? await props.verify(credentials) : true;
      if (!accepted) {
        setPassword("");
        setError("Login incorrect");
        passInput?.focus();
        return;
      }
      props.onLogin?.(credentials);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setBusy(false);
    }
  };

  onMount(() => {
    queueMicrotask(focus);
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "CapsLock") {
        setCaps(event.getModifierState("CapsLock"));
        return;
      }
      if (event.ctrlKey && event.altKey && (event.key === "Delete" || event.key === "Backspace")) {
        event.preventDefault();
        props.onPowerOff?.();
      }
    };
    const onCaps = (event: KeyboardEvent): void => setCaps(event.getModifierState("CapsLock"));
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onCaps);
    onCleanup(() => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onCaps);
    });
  });

  return (
    <div class="orbit-root">
      <section class="orbit-visual">
        <BlackHole speed={1} density={1} />
        <div class="orbit-visual-caption">
          <span>event horizon · tty1</span>
          <span class="orbit-flicker">ascii</span>
        </div>
        <div class="orbit-visual-rule" />
      </section>

      <section class="orbit-panel">
        <div class="orbit-brand">
          <pre class="orbit-mark">{MARK}</pre>
          <div class="orbit-wordmark">COSMOS</div>
          <div class="orbit-subtitle">
            orbit login manager · <span>{props.hostname ?? "cosmos"}</span>
          </div>
        </div>

        <form class="orbit-form" onSubmit={(event) => void submit(event)}>
          <div class="orbit-field">
            <label for="orbit-user">login</label>
            <div class="orbit-input-row">
              <span class="orbit-caret">&gt;</span>
              <input
                id="orbit-user"
                ref={userInput}
                value={username()}
                autocomplete="username"
                autocapitalize="off"
                autocorrect="off"
                spellcheck={false}
                aria-label="Username"
                onInput={(event) => {
                  setUsername(event.currentTarget.value);
                  setError(null);
                }}
              />
            </div>
          </div>

          <div class="orbit-field">
            <label for="orbit-pass">password</label>
            <div class="orbit-input-row">
              <span class="orbit-caret">&gt;</span>
              <input
                id="orbit-pass"
                ref={passInput}
                type="password"
                value={password()}
                autocomplete="current-password"
                aria-label="Password"
                placeholder={passwordRequired() ? "" : "no password set · press enter"}
                onInput={(event) => {
                  setPassword(event.currentTarget.value);
                  setError(null);
                }}
                onKeyUp={(event) => setCaps(event.getModifierState("CapsLock"))}
              />
              <span class="orbit-block" />
            </div>
          </div>

          <div class="orbit-status" aria-live="polite">
            <Show when={error()}>
              <span class="orbit-error">{error()}</span>
            </Show>
            <Show when={!error() && caps()}>
              <span class="orbit-warn">caps lock is on</span>
            </Show>
            <Show when={!error() && !caps()}>
              <span class="orbit-hint">
                {busy() ? "authenticating…" : "enter to authenticate"}
              </span>
            </Show>
          </div>
        </form>

        <footer class="orbit-footer">
          <span>orbit-login-manager {props.version ?? "0.1.0"}</span>
          <span>
            <button
              type="button"
              class="orbit-power"
              onClick={() => props.onPowerOff?.()}
              title="Power off"
            >
              power off
            </button>
          </span>
        </footer>
      </section>
    </div>
  );
}
