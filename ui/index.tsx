import { useEffect } from "react";
import { createRoot } from "react-dom/client";

import { Content } from "../../PowerDeck/src/components/Content";
import { ErrorBoundary } from "../../PowerDeck/src/components/ErrorBoundary";
import { useSettings } from "../../PowerDeck/src/settings/SettingsProvider";

const REFRESH_MS = 5000;

// The window stays open while games start, the charger comes and goes, and the
// panel in Gaming Mode changes things, so it re-reads the state as it runs.
function KeepFresh() {
  const { refresh } = useSettings();
  useEffect(() => {
    const update = () => {
      if (!document.hidden) refresh();
    };
    const id = setInterval(update, REFRESH_MS);
    // Coming back to the window should not show what was true a while ago.
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, [refresh]);
  return null;
}

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <Content>
      <KeepFresh />
    </Content>
  </ErrorBoundary>
);
