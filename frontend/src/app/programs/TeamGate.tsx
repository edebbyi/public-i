import { useEffect, useState, type ReactNode } from "react";

/* ---------------------------------------------------------------------------
   TeamGate  the "are you team?" door in front of the points page.

   Read this before relying on it: this is a doormat, not a lock. The password
   ships inside the JavaScript bundle, so anyone who opens devtools can read
   it, and the standings endpoint is public either way. It keeps passers-by
   out of the leaderboard. It does not protect anything, and nothing secret
   should ever sit behind it.

   What is stored is a flag saying this browser got in  never the password.
   --------------------------------------------------------------------------- */

const PASSWORD = "unwatchedfamforLYFEEEEE!?";
const KEY = "unwatched_team";

const WRONG = [
  "That's not it. Try again.",
  "Still no. It's pinned in the Discord.",
  "Three wrong. We're not saying you're a Flock rep. We're not not saying it.",
  "Okay this is just sad now. Ask Grace.",
];

export function TeamGate({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [value, setValue] = useState("");
  const [tries, setTries] = useState(0);
  const [shake, setShake] = useState(false);

  // localStorage isn't there on the first render pass, so read it after mount.
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === "yes") setOpen(true);
    } catch {
      /* private browsing: they just type it again */
    }
    setReady(true);
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (value.trim() === PASSWORD) {
      try {
        localStorage.setItem(KEY, "yes");
      } catch {
        /* not fatal: this visit still gets through */
      }
      setOpen(true);
      return;
    }
    setTries((t) => t + 1);
    setValue("");
    setShake(true);
    setTimeout(() => setShake(false), 420);
  }

  // Don't flash the door at somebody who already got in.
  if (!ready) return null;

  if (open) {
    return (
      <>
        {children}
        <div className="shell gate-signout">
          <button
            className="button button-ghost"
            onClick={() => {
              try {
                localStorage.removeItem(KEY);
              } catch {
                /* nothing to clear */
              }
              setOpen(false);
              setTries(0);
            }}
            type="button"
          >
            Lock this again
          </button>
        </div>
      </>
    );
  }

  return (
    <section className="shell gate">
      <div className={`gate-card${shake ? " gate-shake" : ""}`}>
        <p className="eyebrow">Members only, allegedly</p>
        <h1>Are you team?</h1>
        <p className="gate-lead">
          If you're team, you know the password. If you're not team, this is about to
          get awkward for one of us.
        </p>

        <form className="gate-form" onSubmit={submit}>
          <label className="field">
            <span>Password</span>
            <input
              autoComplete="off"
              autoFocus
              onChange={(e) => setValue(e.target.value)}
              placeholder="you know the one"
              type="password"
              value={value}
            />
          </label>
          <button className="button" type="submit">
            I'm team
          </button>
        </form>

        {tries > 0 && (
          <p className="gate-wrong">{WRONG[Math.min(tries - 1, WRONG.length - 1)]}</p>
        )}

        <p className="gate-foot">
          Not team yet? Become team:{" "}
          <a href="https://calendar.app.google/NLgcpH7UTqm2HSf57" rel="noreferrer" target="_blank">
            book a meeting
          </a>
          ,{" "}
          <a
            href="https://signal.group/#CjQKIAKqXD1VtFfJfk8RCeeHlGP_7wkizWQgH4vyg4-ggZSlEhD5MZbLrcWA3tMgO0kdk8mC"
            rel="noreferrer"
            target="_blank"
          >
            join our Signal
          </a>{" "}
          or{" "}
          <a href="https://www.instagram.com/unwatchedorg" rel="noreferrer" target="_blank">
            DM us on Instagram
          </a>
          .
        </p>
        <p className="gate-foot gate-foot-quiet">
          Already one of us and locked out? The password is pinned in{" "}
          <strong>#welcome-and-rules</strong>.
        </p>
      </div>
    </section>
  );
}
