import { Show, createSignal } from "solid-js";
import { render } from "solid-js/web";
import "@fontsource-variable/jetbrains-mono";
import { OrbitLoginManager } from "./index";

document.body.style.margin = "0";
document.body.style.background = "#040404";

function Demo() {
  const [active, setActive] = createSignal(false);
  const [user, setUser] = createSignal("cosmos");

  return (
    <Show
      when={!active()}
      fallback={
        <div
          style={{
            display: "grid",
            "place-items": "center",
            height: "100%",
            color: "#d8d8d8",
            "font-family": "monospace",
            background: "#040404",
          }}
        >
          <div style={{ "text-align": "center" }}>
            <div style={{ "letter-spacing": "0.3em" }}>SESSION STARTED</div>
            <p style={{ color: "#6d6d6d" }}>{user()}@tty1</p>
            <button
              type="button"
              onClick={() => setActive(false)}
              style={{
                "margin-top": "18px",
                background: "none",
                border: "1px solid #333",
                color: "#d8d8d8",
                padding: "8px 16px",
                "font-family": "monospace",
                cursor: "pointer",
              }}
            >
              log out
            </button>
          </div>
        </div>
      }
    >
      <OrbitLoginManager
        hostname="rzfan03"
        user="cosmos"
        onLogin={(credentials) => {
          setUser(credentials.username);
          setActive(true);
        }}
        onPowerOff={() => window.close()}
      />
    </Show>
  );
}

render(() => <Demo />, document.getElementById("root")!);
