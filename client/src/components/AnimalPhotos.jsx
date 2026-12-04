// Photo strip for an animal: main photo, thumbnails, add / delete / make main
import { useRef, useState } from 'react';
import { api } from '../api/client.js';
import { animalLabel } from '../utils/animal.js';
import { shrinkImage } from '../utils/image.js';
import ui from '../styles/ui.module.css';
import styles from './AnimalPhotos.module.css';

export default function AnimalPhotos({ animal, onChange }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const main = animal.photos.find((p) => p.isPrimary) || animal.photos[0];

  async function handleFiles(event) {
    const files = [...event.target.files];
    event.target.value = ''; // so the same file can be chosen again
    setBusy(true);
    setError('');
    try {
      for (const file of files) {
        const form = new FormData();
        form.append('photo', await shrinkImage(file));
        await api.upload(`/animals/${animal.id}/photos`, form);
      }
      onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function act(promise) {
    setError('');
    try {
      await promise;
      onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className={ui.card}>
      <h2>Fotoğraflar</h2>
      {main ? (
        <img src={main.url} alt={animalLabel(animal)} className={styles.mainPhoto} />
      ) : (
        <div className={styles.noPhoto}>
          <span aria-hidden="true">🐾</span>
          Henüz fotoğraf yok. Sahiplendirme için güzel bir fotoğraf çok işe yarar!
        </div>
      )}
      {animal.photos.length > 1 && (
        <ul className={styles.thumbs}>
          {animal.photos.map((p) => (
            <li key={p.id} className={p.isPrimary ? styles.thumbActive : styles.thumb}>
              <img src={p.url} alt="" />
              <span className={styles.thumbActions}>
                {!p.isPrimary && (
                  <button type="button" onClick={() => act(api.patch(`/animals/${animal.id}/photos/${p.id}/primary`))}>Ana fotoğraf</button>
                )}
                <button type="button" onClick={() => act(api.delete(`/animals/${animal.id}/photos/${p.id}`))}>Sil</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {animal.photos.length === 1 && (
        <button type="button" className={`${ui.smallButton} ${ui.dangerButton}`}
          onClick={() => act(api.delete(`/animals/${animal.id}/photos/${main.id}`))}>Fotoğrafı sil</button>
      )}
      {/* accept="image/*" lets the phone offer both the camera and the gallery */}
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={handleFiles} />
      <button type="button" className={ui.primaryButton} onClick={() => inputRef.current.click()} disabled={busy}>
        {busy ? 'Yükleniyor…' : '📷 Fotoğraf ekle'}
      </button>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </section>
  );
}
