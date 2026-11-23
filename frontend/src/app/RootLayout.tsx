import { useEffect, useState } from "react";
import { FaFacebook, FaInstagram, FaXTwitter } from "react-icons/fa6";
import { MdEmail } from "react-icons/md";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useParams } from "react-router";
import { fetchCities, type CityMeta } from "./feedData";
import { isLocale, locales, messages, type Locale } from "./i18n";

export type AppContext = {
  locale: Locale;
  t: (typeof messages)["en"];
  cityId: string;
  cityName: string;
};

export function RootLayout() {
  const params = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const locale = isLocale(params.locale) ? params.locale : "en";
  const t = messages[locale] as (typeof messages)["en"];
  const cityId = params.city ?? "";
  const inCity = Boolean(cityId);

  const [cities, setCities] = useState<CityMeta[]>([]);

  useEffect(() => {
    fetchCities().then(setCities).catch(() => {});
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  if (!isLocale(params.locale)) return <Navigate replace to="/en" />;

  const currentCity = cities.find((c) => c.id === cityId);
  const cityName = currentCity?.display_name ?? currentCity?.name ?? cityId;

  function changeLocale(nextLocale: string) {
    const segments = location.pathname.split("/");
    segments[1] = nextLocale;
    navigate(segments.join("/") + location.search);
  }

  function cityPath(nextCityId: string) {
    const section = location.pathname.match(/\/(map|records|action)$/)?.[1];
    return `/${locale}/${nextCityId}${section ? `/${section}` : ""}`;
  }

  return (
    <main>
      <header className="shell app-header">
        <Link className="logo" to={`/${locale}`}>
          <img src="./assets/logo-unwatched.png" alt="" aria-hidden="true" className="logo-icon" />
          unwatched
        </Link>
        {inCity && (
          <nav className="desktop-nav" aria-label="Primary">
            <NavLink end to={`/${locale}/${cityId}`}>
              {t.overview}
            </NavLink>
            <NavLink to={`/${locale}/${cityId}/map`}>{t.map}</NavLink>
            <NavLink to={`/${locale}/${cityId}/records`}>{t.records}</NavLink>
            <NavLink to={`/${locale}/${cityId}/action`}>{t.action}</NavLink>
          </nav>
        )}
        <div className="header-selects">
          {inCity && cities.length > 0 && (
            <label className="city-select">
              <span>{t.city}</span>
              <select
                onChange={(event) => navigate(cityPath(event.target.value))}
                value={cityId}
              >
                {cities.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.display_name ?? option.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            <span>{t.language}</span>
            <select onChange={(event) => changeLocale(event.target.value)} value={locale}>
              {locales.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>
      {inCity && cities.length > 0 && (
        <div className="mobile-location shell">
          <label>
            <span>{t.city}</span>
            <select onChange={(event) => navigate(cityPath(event.target.value))} value={cityId}>
              {cities.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.display_name ?? option.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {inCity && (
        <nav className="mobile-nav shell" aria-label="Section navigation">
          <NavLink end to={`/${locale}/${cityId}`}>
            {t.overview}
          </NavLink>
          <NavLink to={`/${locale}/${cityId}/map`}>{t.map}</NavLink>
          <NavLink to={`/${locale}/${cityId}/records`}>{t.records}</NavLink>
          <NavLink to={`/${locale}/${cityId}/action`}>{t.action}</NavLink>
        </nav>
      )}
      <Outlet context={{ locale, t, cityId, cityName } satisfies AppContext} />
      {inCity ? (
        <footer className="shell site-footer">
          <div className="footer-brand">
            <strong>unwatched</strong>
            <span>{t.privacy}</span>
          </div>
          <nav aria-label={t.socialLabel}>
            <a aria-label={t.email} href="mailto:unwatchedorg@proton.me" title={t.email}>
              <MdEmail aria-hidden="true" />
            </a>
            <a aria-label="Instagram" href="https://instagram.com/unwatched.app" rel="noreferrer" target="_blank" title="Instagram">
              <FaInstagram aria-hidden="true" />
            </a>
            <a aria-label="Facebook" href="https://facebook.com/unwatched" rel="noreferrer" target="_blank" title="Facebook">
              <FaFacebook aria-hidden="true" />
            </a>
            <a aria-label="X" href="https://x.com/unwatched_app" rel="noreferrer" target="_blank" title="X">
              <FaXTwitter aria-hidden="true" />
            </a>
          </nav>
        </footer>
      ) : (
        <footer className="shell home-footer">
          <div aria-label="Language" className="footer-lang-inline">
            {locales.map((option) => (
              <button
                aria-current={locale === option.value ? "true" : undefined}
                key={option.value}
                onClick={() => changeLocale(option.value)}
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>
          <nav aria-label="Footer">
            <a href="#why">About</a>
            <a href="#how-it-works">How it works</a>
            <a href="mailto:hello@unwatched.example">Contact</a>
          </nav>
        </footer>
      )}
    </main>
  );
}
