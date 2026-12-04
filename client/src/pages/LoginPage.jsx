// Login with phone + password. If no account exists yet, it becomes the first-setup form.
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { APP_NAME } from '../config/app.js';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const { user, checking, needsSetup, login, setup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (checking) return null;
  if (user) return <Navigate to={location.state?.from || '/panel'} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (needsSetup) await setup({ fullName, phone, password });
      else await login(phone, password);
      navigate(location.state?.from || '/panel', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.screen}>
      <form className={styles.card} onSubmit={handleSubmit} noValidate>
        <span className={styles.logo}><Icon name="paw" size={30} /></span>
        <h1>{APP_NAME}</h1>
        {needsSetup ? (
          <p className={styles.lead}>Hoş geldiniz! İlk kurulum: yönetici hesabınızı oluşturun. Bu hesapla çalışanlarınızı da ekleyebileceksiniz.</p>
        ) : (
          <p className={styles.lead}>Barınak paneline giriş yapın.</p>
        )}
        {/* Only on the public demo site (built with VITE_DEMO=true): visitors can try the panel */}
        {import.meta.env.VITE_DEMO === 'true' && !needsSetup && (
          <p className={styles.demo}>
            Demo hesabı: telefon <strong>0500 000 00 00</strong>, şifre <strong>demo1234</strong>.
            Veriler uydurmadır ve zaman zaman sıfırlanır.
          </p>
        )}

        {needsSetup && (
          <label className={styles.field}>Adınız soyadınız
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
          </label>
        )}
        <label className={styles.field}>Telefon numarası
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel"
            placeholder="05xx xxx xx xx" />
        </label>
        <label className={styles.field}>Şifre
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={needsSetup ? 'new-password' : 'current-password'}
            placeholder={needsSetup ? 'En az 8 karakter' : ''} />
        </label>

        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="submit" className={styles.button} disabled={busy}>
          {busy ? 'Bekleyin…' : needsSetup ? 'Hesabı oluştur' : 'Giriş yap'}
        </button>
        {!needsSetup && <p className={styles.hint}>Şifrenizi unuttuysanız yöneticiniz yeni şifre verebilir.</p>}
      </form>
    </main>
  );
}
