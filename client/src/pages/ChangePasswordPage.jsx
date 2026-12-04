// Change password. "forced" = first login with a temporary password given by the admin.
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import styles from './LoginPage.module.css';

export default function ChangePasswordPage({ forced = false, onDone }) {
  const { user, changePassword, logout } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    if (next !== repeat) {
      setError('Yeni şifreler aynı değil.');
      return;
    }
    setError('');
    try {
      await changePassword(current, next);
      onDone?.();
    } catch (err) {
      setError(err.message);
    }
  }

  const form = (
    <form className={styles.card} onSubmit={handleSubmit} noValidate>
      <h1>Şifrenizi değiştirin</h1>
      {forced && (
        <p className={styles.lead}>Merhaba {user.fullName}! Yöneticinin verdiği geçici şifre yerine kendi şifrenizi belirleyin.</p>
      )}
      <label className={styles.field}>Şu anki şifre
        <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
      </label>
      <label className={styles.field}>Yeni şifre
        <input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" placeholder="En az 8 karakter" />
      </label>
      <label className={styles.field}>Yeni şifre (tekrar)
        <input type="password" value={repeat} onChange={(e) => setRepeat(e.target.value)} autoComplete="new-password" />
      </label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button type="submit" className={styles.button}>Şifreyi kaydet</button>
      {forced && <button type="button" className={styles.linkButton} onClick={logout}>Çıkış yap</button>}
    </form>
  );

  return forced ? <main className={styles.screen}>{form}</main> : form;
}
