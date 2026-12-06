// Frame for every staff page: sidebar menu on the left, top bar, page content
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { APP_NAME } from '../config/app.js';
import { useAnimals } from '../context/AnimalsContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useAuth, ROLE_LABELS } from '../context/AuthContext.jsx';

// "Doğa Yılmaz" -> "DY"
const initials = (name) => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toLocaleUpperCase('tr')).join('');
import styles from './PanelLayout.module.css';

const MENU = [
  { to: '/panel', label: 'Ana sayfa', icon: 'home', end: true },
  { to: '/panel/hayvanlar', label: 'Hayvanlar', icon: 'paw' },
  { to: '/panel/saglik', label: 'Aşı ve sağlık', icon: 'syringe' },
  { to: '/panel/sahiplendirme', label: 'Sahiplendirme', icon: 'heart' },
  { to: '/panel/ihbar', label: 'İhbar ve nakil', icon: 'phone' },
  { to: '/panel/bagislar', label: 'Bağışlar', icon: 'gift' },
  { to: '/panel/gonulluler', label: 'Gönüllüler', icon: 'users' },
  { to: '/panel/stok', label: 'Stok', icon: 'box' },
  { to: '/panel/giderler', label: 'Giderler', icon: 'receipt' },
];

export default function PanelLayout() {
  const [menuOpen, setMenuOpen] = useState(false); // only used on phones
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const { loadError } = useAnimals();
  const { user, logout } = useAuth();
  const { data: profile } = useApi('/settings/profile'); // shelter name under the logo

  function handleSearch(event) {
    event.preventDefault();
    navigate(`/panel/hayvanlar?q=${encodeURIComponent(search.trim())}`);
  }

  // NavLink gives us isActive, so the current page is highlighted
  const linkClass = ({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link);

  return (
    <div className={styles.shell}>
      <aside className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.brand}>
          <span className={styles.logo}><Icon name="paw" size={22} /></span>
          <span>
            <strong className={styles.brandName}>{APP_NAME}</strong>
            <small className={styles.brandSub}>{profile?.name || ''}</small>
          </span>
        </div>
        <nav aria-label="Ana menü" className={styles.nav}>
          {MENU.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}
              onClick={() => setMenuOpen(false)}>
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
          <div className={styles.spacer} />
          <NavLink to="/panel/ayarlar" className={linkClass} onClick={() => setMenuOpen(false)}>
            <Icon name="settings" />
            Ayarlar
          </NavLink>
        </nav>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <button className={styles.menuButton} aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}>
            <Icon name="menu" />
            <span className={styles.menuLabel}>Menü</span>
          </button>
          <form className={styles.search} onSubmit={handleSearch} role="search">
            <Icon name="search" size={18} />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Numara, ad veya çip no ara" aria-label="Hayvan ara" />
          </form>
          <div className={styles.user}>
            <span className={styles.avatar}>{initials(user.fullName)}</span>
            <span className={styles.userText}>
              <strong>{user.fullName}</strong>
              <small>{ROLE_LABELS[user.role]}</small>
            </span>
            <button type="button" className={styles.logout} onClick={logout}>Çıkış</button>
          </div>
        </header>
        <main className={styles.content}>
          {loadError && <p className={styles.loadError} role="alert">{loadError}</p>}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
