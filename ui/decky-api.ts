// Stands in for @decky/api in the desktop app: the same calls, sent over the
// plugin's local socket.
import { Router } from "./decky-ui";

interface Answer {
  ok: boolean;
  result?: any;
  error?: string;
}

declare global {
  interface Window {
    powerdeck: { call: (method: string, args: unknown[]) => Promise<Answer> };
  }
}

function adapt(state: any) {
  // Controller emulation and ROG Ally controls are not offered here.
  state.capabilities.controller = { ...state.capabilities.controller, available: false };
  state.capabilities.rog_ally = null;
  // The panel asks Steam which game is running; here the plugin's answer is
  // the profile it has active.
  const game = String(state.current_profile_id).replace(/_(ac|battery)$/, "");
  Router.MainRunningApp =
    game === "00000000" ? undefined : { appid: game, display_name: `Game ${game}` };
  return state;
}

export function callable<Args extends unknown[], Result>(method: string) {
  return async (...args: Args): Promise<Result> => {
    const answer = await window.powerdeck.call(method, args);
    if (!answer.ok) throw answer.error ?? "PowerDeck EX refused the request";
    return (method === "get_state" ? adapt(answer.result) : answer.result) as Result;
  };
}
