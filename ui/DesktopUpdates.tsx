// Replaces sections/Updates in the desktop app: installing and updating the
// plugin stays in Gaming Mode.
import { PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";

import { useSettings } from "../../PowerDeck/src/settings/SettingsProvider";

export function UpdatesSection({ locked }: { locked?: boolean }) {
  const { state, setPerGameEnabled } = useSettings();
  if (!state) return null;

  return (
    <PanelSection title="Plugin">
      {!locked && (
        <PanelSectionRow>
          <ToggleField
            label="Per-Game Profiles"
            description="Enable different power settings for each game"
            checked={state.per_game_profiles_enabled}
            onChange={(v) => setPerGameEnabled(v)}
          />
        </PanelSectionRow>
      )}
      <PanelSectionRow>
        <div className="version">PowerDeck EX v{state.plugin_version}</div>
      </PanelSectionRow>
    </PanelSection>
  );
}
