// Signs someone in with X through Privy and hands back a Privy access token, which the Yumori service checks.
// The Privy session is dropped straight away: Yumori keeps its own, and the next person can use another account.
import { Component, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { PrivyProvider, useLoginWithOAuth, usePrivy } from "@privy-io/react-auth";

const returning = () => /[?&]privy_oauth_(code|state)=/.test(window.location.search);

function Flow({ begin, onToken, onError }) {
  const { ready, authenticated, getAccessToken, logout } = usePrivy();
  const { initOAuth } = useLoginWithOAuth({ onError: (e) => onError(/cancel|denied|exited/i.test(String(e)) ? "X sign-in was cancelled." : "X sign-in didn't finish. Try again.") });
  const did = useRef(false);
  useEffect(() => {
    if (!ready || did.current) return;
    if (authenticated) {
      did.current = true;
      getAccessToken().then(async (t) => { if (!t) throw new Error("no token"); onToken(t); await logout().catch(() => {}); }).catch(() => onError("X sign-in didn't finish. Try again."));
    } else if (begin && !returning()) {
      did.current = true;
      initOAuth({ provider: "twitter" }).catch(() => onError("Couldn't open X. Try again."));
    }
  }, [ready, authenticated]);
  return null;
}

class Catch extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch() { this.props.onError("X sign-in couldn't start. Try again later."); }
  render() { return this.state.broken ? null : this.props.children; }
}

let root;
export function signIn({ appId, begin, onToken, onError }) {
  root?.unmount();
  const el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  root.render(
    <Catch onError={onError}><PrivyProvider appId={appId} config={{ loginMethods: ["twitter"], embeddedWallets: { ethereum: { createOnLogin: "off" }, solana: { createOnLogin: "off" } }, appearance: { theme: "dark" } }}>
      <Flow begin={begin} onToken={onToken} onError={onError} />
    </PrivyProvider></Catch>,
  );
}
