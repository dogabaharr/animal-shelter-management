// Supplies (stock): what the shelter has on hand. Only staff see this page.
// One tap to say "some came in" or "some was used"; items can be added and removed.
import { useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import ChoiceChips from '../components/ChoiceChips.jsx';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import ui from '../styles/ui.module.css';
import styles from './SuppliesPage.module.css';

const UNITS = ['kg', 'torba', 'adet', 'kutu', 'litre', 'paket'];
const QUICK = [1, 5, 10];

// 12.5 -> "12,5"
const amountText = (n) => Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 });

export default function SuppliesPage() {
  const { data, error, reload } = useApi('/supplies');
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState('');
  const lowCount = data?.filter((s) => s.low).length || 0;

  return (
    <div className={ui.page}>
      <div className={ui.header}>
        <div>
          <h1>Stok</h1>
          <p className={ui.muted}>
            {lowCount > 0 ? `${lowCount} malzeme azaldı.` : 'Mama, kum, ilaç: elinizde ne kadar olduğunu buradan takip edin.'}
          </p>
        </div>
        {!showForm && (
          <button type="button" className={ui.primaryButton} onClick={() => { setShowForm(true); setMessage(''); }}>
            + Malzeme ekle
          </button>
        )}
      </div>

      {message && <p className={ui.success} role="status">{message}</p>}
      {showForm && (
        <SupplyForm
          onCancel={() => setShowForm(false)}
          onSaved={(text) => { setShowForm(false); setMessage(text); reload(); }}
        />
      )}
      {error && <p className={ui.error} role="alert">{error}</p>}

      <section className={ui.card}>
        {data && data.length === 0 && (
          <EmptyState icon="🥣" title="Listede malzeme yok"
            text="&quot;Malzeme ekle&quot; ile mama, kum, ilaç gibi şeyleri ekleyin. Azalınca ana sayfada size hatırlatırız." />
        )}
        <ul className={ui.list}>
          {data?.map((item) => (
            <SupplyRow key={item.id} item={item} onChanged={(text) => { setMessage(text); reload(); }} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function SupplyRow({ item, onChanged }) {
  const [mode, setMode] = useState(null); // 'in' | 'out' | 'edit' | null
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function open(next) {
    setMode(mode === next ? null : next);
    setAmount('');
    setError('');
  }

  async function saveChange(value) {
    const n = Number(String(value).replace(',', '.'));
    if (!n || n <= 0) { setError('Bir miktar yazın.'); return; }
    setSaving(true);
    setError('');
    try {
      await api.patch(`/supplies/${item.id}/quantity`, { change: mode === 'in' ? n : -n });
      setMode(null);
      onChanged(`${item.name}: ${amountText(n)} ${item.unit} ${mode === 'in' ? 'eklendi' : 'düşüldü'}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className={styles.row}>
      <div className={styles.top}>
        <span className={ui.grow}>
          <strong>{item.name}</strong>
          <span className={ui.muted}>
            {item.minQuantity !== null ? `${amountText(item.minQuantity)} ${item.unit} altına inince uyarır` : 'Uyarı yok'}
          </span>
        </span>
        <span className={styles.qty}>
          <span className={ui.amount}>{amountText(item.quantity)} {item.unit}</span>
          {item.low && <span className={`${ui.badge} ${ui.badgeUrgent}`}>Azaldı</span>}
        </span>
      </div>

      <div className={styles.buttons}>
        <button type="button" className={ui.smallButton} aria-expanded={mode === 'in'} onClick={() => open('in')}>+ Geldi</button>
        <button type="button" className={ui.smallButton} aria-expanded={mode === 'out'} onClick={() => open('out')} disabled={item.quantity === 0}>− Kullanıldı</button>
        <button type="button" className={`${ui.smallButton} ${styles.edit}`} aria-expanded={mode === 'edit'} onClick={() => open('edit')}>Düzenle</button>
      </div>

      {(mode === 'in' || mode === 'out') && (
        <div className={styles.panel}>
          <span className={ui.muted}>{mode === 'in' ? 'Ne kadar geldi?' : 'Ne kadar kullanıldı?'}</span>
          <div className={styles.quick}>
            {QUICK.map((q) => (
              <button key={q} type="button" className={ui.secondaryButton} disabled={saving} onClick={() => saveChange(q)}>
                {q} {item.unit}
              </button>
            ))}
          </div>
          <form className={ui.inlineForm} onSubmit={(e) => { e.preventDefault(); saveChange(amount); }}>
            <input type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)}
              placeholder={`Başka miktar (${item.unit})`} aria-label={`Miktar (${item.unit})`} />
            <button type="submit" className={ui.primaryButton} disabled={saving}>Kaydet</button>
          </form>
          {error && <p className={ui.error} role="alert">{error}</p>}
        </div>
      )}

      {mode === 'edit' && (
        <SupplyForm item={item} onCancel={() => setMode(null)}
          onSaved={(text) => { setMode(null); onChanged(text); }} />
      )}
    </li>
  );
}

// Used both to add a new item and to edit (or remove) an existing one
function SupplyForm({ item, onCancel, onSaved }) {
  const editing = Boolean(item);
  const [name, setName] = useState(item?.name || '');
  const [unit, setUnit] = useState(item?.unit || 'kg');
  const [quantity, setQuantity] = useState('');
  const [minQuantity, setMinQuantity] = useState(item?.minQuantity ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const units = UNITS.includes(unit) ? UNITS : [...UNITS, unit];
  const num = (v) => String(v).replace(',', '.');

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = { name, unit, minQuantity: minQuantity === '' ? null : num(minQuantity) };
      if (editing) {
        await api.put(`/supplies/${item.id}`, body);
        onSaved(`${name} güncellendi.`);
      } else {
        await api.post('/supplies', { ...body, quantity: quantity === '' ? 0 : num(quantity) });
        onSaved(`${name} stoğa eklendi.`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    if (!window.confirm(`"${item.name}" stok listesinden çıkarılsın mı?`)) return;
    setSaving(true);
    try {
      await api.delete(`/supplies/${item.id}`);
      onSaved(`${item.name} listeden çıkarıldı.`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className={editing ? styles.panel : ui.card} onSubmit={handleSubmit} noValidate>
      {!editing && <h2>Yeni malzeme</h2>}
      <label className={ui.field}>Adı *
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Örn. Yavru köpek maması" />
      </label>
      <div className={ui.field}>Birim *
        <ChoiceChips label="Birim" options={units} value={unit} onChange={setUnit} />
      </div>
      <div className={ui.row}>
        {!editing && (
          <label className={ui.field}>Şu an ne kadar var?
            <input type="text" inputMode="decimal" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="0" />
          </label>
        )}
        <label className={ui.field}>Kaçın altına inince uyarsın? (isteğe bağlı)
          <input type="text" inputMode="decimal" value={minQuantity} onChange={(e) => setMinQuantity(e.target.value)} placeholder="Örn. 10" />
        </label>
      </div>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.actions}>
        {editing && (
          <button type="button" className={`${ui.secondaryButton} ${ui.dangerButton} ${styles.remove}`} onClick={handleRemove} disabled={saving}>
            Listeden çıkar
          </button>
        )}
        <button type="button" className={ui.secondaryButton} onClick={onCancel}>Vazgeç</button>
        <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </form>
  );
}
