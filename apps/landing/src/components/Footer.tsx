import { Logo } from "./Nav";
import { LINKS } from "../config";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <Logo />
        <p className="footer-tagline">Le compagnon budget des familles.</p>
        <nav className="footer-links" aria-label="Liens de pied de page">
          <a href="#fonctionnalites">Fonctionnalités</a>
          <a href="#education">Éducation financière</a>
          <a href="#faq">FAQ</a>
          <a href={LINKS.contact}>Contact</a>
          <a href={LINKS.legal}>Mentions légales</a>
        </nav>
        <p className="footer-copy">
          © {new Date().getFullYear()} PennyMoments · Fait avec soin en France
        </p>
      </div>
    </footer>
  );
}
