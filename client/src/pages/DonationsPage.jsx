// Donations: write down money that came in, see this month's total
import EmptyState from '../components/EmptyState.jsx';
import { useState } from 'react';
import ChoiceChips from '../components/ChoiceChips.jsx';
import MonthNav from '../components/MonthNav.jsx';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { formatMoney, monthName, thisMonth, today } from '../utils/format.js';
import { formatDate } from '../utils/animal.js';
import ui from '../styles/ui.module.css';

const METHODS = { Havale: 'bank_transfer', Nakit: 'cash', Diğer: 'other' };
const METHOD_LABELS = { bank_transfer: 'Havale', cash: 'Nakit', other: 'Diğer' };

export default function DonationsPage() {
  const [month, setMonth] = useState(thisMonth());
  const { data, error, reload } = useApi(`/donations?month=${month}`);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState('');

  async function markReceived(id) {
    await api.post(`/donations/${id}/received`);
    setMessage('Bağış geldi olarak işaretlendi.');
    reload();
  }

  return (
    <div className={ui.page}>
      <div className={ui.header}>
        <div>
          <h1>Bağışlar</h1>
          <p className={ui.muted}>Gelen her bağışı buraya yazın. Bağışçılara ve denetimde göstermek için kolaylık sağlar.</p>
        </div>
        {!showForm && (
          <button type="button" className={ui.primaryButton} onClick={() => { setShowForm(true); setMessage(''); }}>
            + Bağış ekle
          </button>
        )}
      </div>

      {message && <p className={ui.success} role="status">{message}</p>}
      {showForm && (
        <DonationForm
          onCancel={() => setShowForm(false)}
          onSaved={(text) => { setShowForm(false); setMessage(text); reload(); }}
        />
      )}
      {error && <p className={ui.error} role="alert">{error}</p>}

      {data && data.pending.length > 0 && (
        <section className={ui.card}>
          <h2>Gelmesi beklenen ({data.pending.length})</h2>
          <p className={ui.muted}>Sitede "bağış yapacağım" diyenler. Hesaba geçince "Geldi" deyin.</p>
          <ul className={ui.list}>
            {data.pending.map((d) => (
              <li key={d.id} className={ui.item}>
                <span className={ui.grow}>
                  <strong>{d.donor_name || 'İsimsiz'}</strong>
                  <span className={ui.muted}>Kod: {d.reference_code || '—'} · {formatDate(d.day)}</span>
                </span>
                <span className={ui.amount}>{formatMoney(d.amount)}</span>
                <button type="button" className={ui.smallButton} onClick={() => markReceived(d.id)}>Geldi</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={ui.card}>
        <div className={ui.header}>
          <div className={ui.total}>
            <strong>{data ? formatMoney(data.total) : '…'}</strong>
            <span className={ui.muted}>{monthName(month)} toplamı</span>
          </div>
          <MonthNav month={month} onChange={setMonth} />
        </div>
        {data && data.donations.length === 0 && (
          <EmptyState icon="🎁" title="Bu ay henüz bağış yazılmadı" text="Hesaba gelen havaleleri ya da elden alınan bağışları &quot;Bağış ekle&quot; ile yazın." />
        )}
        <ul className={ui.list}>
          {data?.donations.map((d) => (
            <li key={d.id} className={ui.item}>
              <span className={ui.grow}>
                <strong>{d.donor_name || 'İsimsiz bağışçı'}</strong>
                <span className={ui.muted}>{formatDate(d.day)} · {METHOD_LABELS[d.payment_method]}{d.message ? ` · ${d.message}` : ''}</span>
              </span>
              <span className={ui.amount}>{formatMoney(d.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function DonationForm({ onCancel, onSaved }) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Havale');
  const [date, setDate] = useState(today());
  const [donorName, setDonorName] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/donations', { amount, paymentMethod: METHODS[method], date, donorName, note });
      onSaved(`${formatMoney(amount)} bağış kaydedildi.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={ui.card} onSubmit={handleSubmit} noValidate>
      <h2>Yeni bağış</h2>
      <div className={ui.row}>
        <label className={ui.field}>Tutar (TL) *
          <input type="number" inputMode="decimal" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
        </label>
        <label className={ui.field}>Tarih *
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <div className={ui.field}>Nasıl geldi? *
        <ChoiceChips label="Ödeme şekli" options={Object.keys(METHODS)} value={method} onChange={setMethod} />
      </div>
      <div className={ui.row}>
        <label className={ui.field}>Bağışçı (isteğe bağlı)
          <input value={donorName} onChange={(e) => setDonorName(e.target.value)} placeholder="Örn. Ayşe Hanım" />
        </label>
        <label className={ui.field}>Not (isteğe bağlı)
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Örn. mama için" />
        </label>
      </div>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.actions}>
        <button type="button" className={ui.secondaryButton} onClick={onCancel}>Vazgeç</button>
        <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </form>
  );
}
