import { useState, useEffect } from "react";
import { useOutletContext } from "react-router";
import type { AppContext } from "./RootLayout";

type ZipResult = { city: string; state: string };

export function NewsletterSignup() {
  const { t } = useOutletContext<AppContext>();
  const [email, setEmail] = useState("");
  const [zip, setZip] = useState("");
  const [location, setLocation] = useState<ZipResult | null>(null);
  const [zipError, setZipError] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (zip.length !== 5) {
      setLocation(null);
      setZipError("");
      return;
    }
    setZipError("");
    fetch(`https://api.zippopotam.us/us/${zip}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        const place = data?.places?.[0];
        if (place) {
          setLocation({ city: place["place name"], state: place["state abbreviation"] });
        } else {
          setZipError(t.newsletterZipNotFound);
        }
      })
      .catch(() => {
        setZipError(t.newsletterZipNotFound);
        setLocation(null);
      });
  }, [zip, t.newsletterZipNotFound]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || status === "loading") return;
    setStatus("loading");
    try {
      const res = await fetch("/.netlify/functions/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          zip,
          city: location?.city ?? "",
          state: location?.state ?? "",
        }),
      });
      if (res.ok) {
        setStatus("success");
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorMsg((data as { error?: string }).error ?? t.newsletterError);
        setStatus("error");
      }
    } catch {
      setErrorMsg(t.newsletterError);
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="newsletter-signup">
        <p className="newsletter-success">{t.newsletterSuccess}</p>
      </div>
    );
  }

  return (
    <div className="newsletter-signup">
      <div className="newsletter-inner">
        <div className="newsletter-text">
          <h3>{t.newsletterTitle}</h3>
          <p>{t.newsletterBody}</p>
        </div>
        <form className="newsletter-form" onSubmit={handleSubmit}>
          <div className="newsletter-fields">
            <div className="newsletter-field">
              <label htmlFor="nl-email">{t.email}</label>
              <input
                id="nl-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={status === "loading"}
              />
            </div>
            <div className="newsletter-field">
              <label htmlFor="nl-zip">{t.newsletterZipLabel}</label>
              <input
                id="nl-zip"
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={zip}
                onChange={(e) => setZip(e.target.value.replace(/\D/g, ""))}
                placeholder={t.newsletterZipPlaceholder}
                disabled={status === "loading"}
              />
              {location && (
                <span className="zip-detected">
                  {location.city}, {location.state}
                </span>
              )}
              {zipError && <span className="zip-error">{zipError}</span>}
            </div>
          </div>
          {status === "error" && <p className="newsletter-form-error">{errorMsg}</p>}
          <button
            className="button primary"
            type="submit"
            disabled={status === "loading" || !email}
          >
            {status === "loading" ? t.newsletterSending : t.newsletterCta}
          </button>
        </form>
      </div>
    </div>
  );
}
