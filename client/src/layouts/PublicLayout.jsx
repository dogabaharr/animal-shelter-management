// Frame of the public website: emergency bar, header, footer.
// The shelter's own name comes from Settings, so every association shows its own name.
import { Link, Outlet } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { prettyPhone, internationalPhone, socialLinks } from '../utils/publicText.js';
import s from '../pages/public/public.module.css';

export default function PublicLayout() {
  const { data: site } = useApi('/public/site');
  const name = site?.name || '';

  return (
    <div className={s.site}>
      {site?.phone && (
        <div className={s.emergency}>
          🚑 Yaralı ya da zor durumda bir hayvan mı gördünüz? Bizi arayın:{' '}
          <a href={`tel:+${internationalPhone(site.phone)}`}>{prettyPhone(site.phone)}</a>
          {site.showRescueForm && <> ya da <Link to="/ihbar">siteden bildirin</Link></>}
        </div>
      )}
      <header className={s.header}>
        <Link to="/" className={s.brand}>
          {site?.logoUrl
            ? <img src={site.logoUrl} alt="" className={s.brandImage} />
            : <span className={s.brandLogo} aria-hidden="true">🐾</span>}
          <span>{name}</span>
        </Link>
        <nav className={s.nav} aria-label="Site menüsü">
          {site?.showAdoption !== false && <a href="/#yuva-arayanlar">Sahiplen</a>}
          <a href="/#destek">Destek ol</a>
          <a href="/#gonullu">Gönüllü ol</a>
          {site?.showRescueForm && <Link to="/ihbar">İhbar et</Link>}
          {(site?.about_text || socialLinks(site).length > 0) && <a href="/#hakkimizda">Hakkımızda</a>}
        </nav>
        {/* Staff sign-in: small but always visible at the top, so shelter staff find it easily */}
        <Link to="/giris" className={s.staffLogin}>🔑 Personel girişi</Link>
      </header>

      <main>
        <Outlet context={site} />
      </main>

      <footer className={s.footer}>
        <div>
          <strong>{name}</strong>
          {(site?.city || site?.district) && <span> · {[site.district, site.city].filter(Boolean).join(', ')}</span>}
        </div>
        <div className={s.footerLinks}>
          {socialLinks(site).map((l) => <a key={l.key} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>)}
          <Link to="/aydinlatma-metni">KVKK aydınlatma metni</Link>
          <Link to="/giris">Personel girişi</Link>
        </div>
      </footer>
    </div>
  );
}
