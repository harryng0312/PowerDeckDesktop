// One request to the PowerDeck plugin over its local socket.
const net = require("net");

const TIMEOUT_MS = 15000;
const REASONS = {
  ENOENT: "PowerDeck EX plugin is not running. Check that Decky is running and PowerDeck EX is installed.",
  ECONNREFUSED: "PowerDeck EX plugin is not running. Check that Decky is running and PowerDeck EX is installed.",
  EACCES: "This user may not use PowerDeck EX. Sign in as the user Decky was installed for.",
};

/** Resolves to {ok: true, result} or {ok: false, error}; never rejects. */
function call(path, method, args) {
  return new Promise((resolve) => {
    const socket = net.createConnection(path);
    let answer = "";
    const done = (value) => {
      socket.destroy();
      resolve(value);
    };
    const fail = (error) => done({ ok: false, error });
    socket.setEncoding("utf8");
    socket.setTimeout(TIMEOUT_MS, () => fail("PowerDeck EX did not answer"));
    socket.on("connect", () => socket.write(JSON.stringify({ method, args }) + "\n"));
    socket.on("data", (chunk) => (answer += chunk));
    socket.on("end", () => {
      try {
        done(JSON.parse(answer));
      } catch {
        fail("PowerDeck EX sent an unreadable answer");
      }
    });
    socket.on("error", (error) => fail(REASONS[error.code] ?? error.message));
  });
}

module.exports = { call };
