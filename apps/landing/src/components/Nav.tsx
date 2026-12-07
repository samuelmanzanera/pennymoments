import { useEffect, useState } from "react";
import { LINKS, APP_NAME } from "../config";

const NAV_ITEMS = [
  { href: "#apercu", label: "L'app en vrai" },
  { href: "#fonctionnalites", label: "Fonctionnalités" },
  { href: "#education", label: "Éducation financière" },
  { href: "#temoignages", label: "Témoignages" },
  { href: "#faq", label: "FAQ" },
];

export function Logo() {
  return (
    <a href="#" className="logo" aria-label={`${APP_NAME} — accueil`}>
      <span className="logo-mark" aria-hidden="true">
        P
      </span>
      <span className="logo-name">{APP_NAME}</span>
    </a>
  );
}

export function StoreButtons({ className = "" }: { className?: string }) {
  return (
    <div className={`store-buttons ${className}`}>
      <a className="btn btn-primary" href={LINKS.appStore} target="_blank" rel="noreferrer">
        <span className="btn-store-label">Télécharger sur</span>
        <span className="btn-store-name">App&nbsp;Store</span>
      </a>
      {LINKS.googlePlay ? (
        <a className="btn btn-outline" href={LINKS.googlePlay} target="_blank" rel="noreferrer">
          <span className="btn-store-label">Disponible sur</span>
          <span className="btn-store-name">Google&nbsp;Play</span>
        </a>
      ) : (
        <span className="btn btn-outline btn-disabled" aria-disabled="true">
          <span className="btn-store-label">Bientôt sur</span>
          <span className="btn-store-name">Google&nbsp;Play</span>
        </span>
      )}
    </div>
  );
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`nav ${scrolled ? "nav-scrolled" : ""}`}>
      <div className="container nav-inner">
        <Logo />
        <nav className={`nav-links ${open ? "nav-open" : ""}`} aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </a>
          ))}
          <a
            className="btn btn-primary nav-cta"
            href={LINKS.appStore}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
          >
            Télécharger l'app
          </a>
        </nav>
        <button
          className="nav-toggle"
          aria-expanded={open}
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
