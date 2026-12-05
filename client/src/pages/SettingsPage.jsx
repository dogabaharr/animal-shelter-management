// Settings: shelter details (shown on the public site) and the short lists
import { useRef, useState } from 'react';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useAnimals } from '../context/AnimalsContext.jsx';
import { useAuth, ROLE_LABELS } from '../context/AuthContext.jsx';
import ChoiceChips from '../components/ChoiceChips.jsx';
import ChangePasswordPage from './ChangePasswordPage.jsx';
import { shrinkImage } from '../utils/image.js';
import ui from '../styles/ui.module.css';

export default function SettingsPage() {
  const { isAdmin } = useAuth();
  return (
    <div className={ui.page}>
      <div>
        <h1>Ayarlar</h1>
        <p className={ui.muted}>Barınak bilgileri açık sitede ve bağış sayfasında görünür.</p>
      </div>
      <ProfileForm />
      <LogoSettings />
      <AdoptionSiteSetting />
      <RescueFormSetting />
      <SupplyNeedsSetting />
      <SpeciesSettings />
      <VaccineSettings />
      <RequiredVaccineSettings />
      <ExpenseCategorySettings />
      {isAdmin && <StaffSettings />}
      {isAdmin && <PrivacySettings />}
      <MyPassword />
    </div>
  );
}

// Some shelters don't do adoptions through the website: they can hide that part of the public site
function AdoptionSiteSetting() {
  const { data, reload } = useApi('/settings/profile');
  const [error, setError] = useState('');

  async function change(choice) {
    setError('');
    try {
      await api.patch('/settings/show-adoption', { enabled: choice === 'Açık' });
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!data) return null;
  return (
    <section className={ui.card}>
      <h2>Açık sitede sahiplendirme</h2>
      <p className={ui.muted}>
        {data.showAdoption
          ? 'Açık sitede "Yuva arayanlar" bölümü görünüyor. Yuva arayan hayvan yokken orada "Şu an yuva arayan dostumuz yok" yazar.'
          : 'Kapalı: açık sitede sahiplendirme bölümü ve başvuru formu görünmez. Bağış ve gönüllülük kısımları durur.'}
      </p>
      <ChoiceChips label="Açık sitede sahiplendirme" options={['Açık', 'Kapalı']}
        value={data.showAdoption ? 'Açık' : 'Kapalı'} onChange={change} />
      {error && <p className={ui.error} role="alert">{error}</p>}
    </section>
  );
}

// Citizens can send rescue reports (ihbar) from the public site; it can be turned off
function RescueFormSetting() {
  const { data, reload } = useApi('/settings/profile');
  const [error, setError] = useState('');

  async function change(choice) {
    setError('');
    try {
      await api.patch('/settings/show-rescue-form', { enabled: choice === 'Açık' });
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!data) return null;
  return (
    <section className={ui.card}>
      <h2>Açık sitede ihbar formu</h2>
      <p className={ui.muted}>
        {data.showRescueForm
          ? 'Açık: insanlar sitedeki "İhbar et" formundan yardıma ihtiyacı olan hayvanları bildirebilir. Gelenler İhbarlar sayfasına "Siteden" etiketiyle düşer.'
          : 'Kapalı: sitede form görünmez, ihbarlar yalnızca telefonla gelir.'}
      </p>
      <ChoiceChips label="Açık sitede ihbar formu" options={['Açık', 'Kapalı']}
        value={data.showRescueForm ? 'Açık' : 'Kapalı'} onChange={change} />
      {error && <p className={ui.error} role="alert">{error}</p>}
    </section>
  );
}

// Supplies running low can be listed on the public site so donors know what to bring
function SupplyNeedsSetting() {
  const { data, reload } = useApi('/settings/profile');
  const [error, setError] = useState('');

  async function change(choice) {
    setError('');
    try {
      await api.patch('/settings/show-supply-needs', { enabled: choice === 'Açık' });
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!data) return null;
  return (
    <section className={ui.card}>
      <h2>Açık sitede "İhtiyacımız var" listesi</h2>
      <p className={ui.muted}>
        {data.showSupplyNeeds
          ? 'Açık: Stok sayfasında azalan malzemelerin sadece adları sitede "Şu an ihtiyacımız var" diye görünür. Miktarlar görünmez.'
          : 'Kapalı: stok bilgisi sitede hiç görünmez.'}
      </p>
      <ChoiceChips label="Açık sitede ihtiyaç listesi" options={['Açık', 'Kapalı']}
        value={data.showSupplyNeeds ? 'Açık' : 'Kapalı'} onChange={change} />
      {error && <p className={ui.error} role="alert">{error}</p>}
    </section>
  );
}

// The shelter's own logo, shown at the top of the public site (the panel keeps the app's own icon)
function LogoSettings() {
  const { data, reload } = useApi('/settings/profile');
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleFile(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    await run(async () => {
      const form = new FormData();
      form.append('photo', await shrinkImage(file));
      await api.upload('/settings/logo', form);
    });
  }

  return (
    <section className={ui.card}>
      <h2>Barınak logosu</h2>
      <p className={ui.muted}>Açık sitenin en üstünde, barınağınızın adının yanında görünür. Logo yoksa pati simgesi çıkar.</p>
      <div className={ui.item}>
        {data?.logoUrl
          ? <img src={data.logoUrl} alt="Barınak logosu" className={ui.thumb} />
          : <span className={ui.thumbEmpty} aria-hidden="true">🐾</span>}
        <span className={ui.actions}>
          <input ref={inputRef} type="file" accept="image/*" hidden onChange={handleFile} />
          <button type="button" className={ui.primaryButton} disabled={busy} onClick={() => inputRef.current.click()}>
            {busy ? 'Yükleniyor…' : data?.logoUrl ? 'Logoyu değiştir' : '📷 Logo yükle'}
          </button>
          {data?.logoUrl && (
            <button type="button" className={`${ui.smallButton} ${ui.dangerButton}`} disabled={busy}
              onClick={() => run(() => api.delete('/settings/logo'))}>Kaldır</button>
          )}
        </span>
      </div>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </section>
  );
}

const PROFILE_FIELDS = [
  ['name', 'Barınak ya da dernek adı *', 'text'],
  ['phone', 'Telefon (ihbar ve sahiplendirme için)', 'tel'],
  ['city', 'İl', 'text'],
  ['district', 'İlçe', 'text'],
  ['address', 'Dernek adresi (KVKK metninde görünür)', 'text'],
  ['iban', 'IBAN', 'text'],
  ['iban_holder', 'Hesap sahibi', 'text'],
  ['instagram_url', 'Instagram adresi', 'url'],
  ['x_url', 'X (Twitter) adresi', 'url'],
  ['facebook_url', 'Facebook adresi', 'url'],
  ['tiktok_url', 'TikTok adresi', 'url'],
  ['youtube_url', 'YouTube adresi', 'url'],
];

// null values from the database become empty boxes
const toForm = (profile) => Object.fromEntries(Object.entries(profile).map(([k, v]) => [k, v ?? '']));

function ProfileForm() {
  const { data } = useApi('/settings/profile');
  if (!data) return <section className={ui.card}><p className={ui.muted}>Yükleniyor…</p></section>;
  return <ProfileFields initial={toForm(data)} />;
}

function ProfileFields({ initial }) {
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const change = (key) => (e) => { setForm({ ...form, [key]: e.target.value }); setMessage(''); };

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    try {
      const saved = await api.put('/settings/profile', {
        name: form.name, phone: form.phone, city: form.city, district: form.district, address: form.address,
        iban: form.iban, ibanHolder: form.iban_holder, instagramUrl: form.instagram_url,
        xUrl: form.x_url, facebookUrl: form.facebook_url, tiktokUrl: form.tiktok_url, youtubeUrl: form.youtube_url,
        aboutText: form.about_text, kvkkText: form.kvkk_text,
      });
      setForm(toForm(saved));
      setMessage('Kaydedildi.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className={ui.card} onSubmit={handleSubmit} noValidate>
      <h2>Barınak bilgileri</h2>
      <div className={ui.row}>
        {PROFILE_FIELDS.map(([key, label, type]) => (
          <label key={key} className={ui.field}>{label}
            <input type={type} value={form[key]} onChange={change(key)} />
          </label>
        ))}
      </div>
      <label className={ui.field}>Hakkımızda (açık sitede görünür)
        <textarea value={form.about_text} onChange={change('about_text')} />
      </label>
      <label className={ui.field}>KVKK aydınlatma metni (isteğe bağlı)
        <span className={ui.muted}>
          Boş bırakırsanız sitede, yukarıdaki bilgilerle doldurulmuş hazır metin görünür. Avukatınızın hazırladığı bir metin varsa buraya yapıştırın.
        </span>
        <textarea value={form.kvkk_text} onChange={change('kvkk_text')} rows={4} />
      </label>
      {error && <p className={ui.error} role="alert">{error}</p>}
      {message && <p className={ui.success} role="status">{message}</p>}
      <div className={ui.actions}>
        <button type="submit" className={ui.primaryButton}>Kaydet</button>
      </div>
    </form>
  );
}

// A list of tags + a small "add" box. Used for species and expense types.
function TagSettings({ title, hint, items, placeholder, onAdd }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    try {
      await onAdd(name);
      setName('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className={ui.card}>
      <h2>{title}</h2>
      {hint && <p className={ui.muted}>{hint}</p>}
      <div className={ui.tagList}>{items.map((item) => <span key={item} className={ui.tag}>{item}</span>)}</div>
      <form className={ui.inlineForm} onSubmit={handleSubmit}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
        <button type="submit" className={ui.primaryButton} disabled={!name.trim()}>Ekle</button>
      </form>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </section>
  );
}

function SpeciesSettings() {
  const { speciesList, addSpecies } = useAnimals();
  return (
    <TagSettings title="Hayvan türleri" items={speciesList} placeholder="Yeni tür, ör. Tavşan" onAdd={addSpecies}
      hint="Hayvan eklerken bu türler seçilir." />
  );
}

function ExpenseCategorySettings() {
  const { data, reload } = useApi('/expense-categories');
  return (
    <TagSettings title="Gider türleri" items={data?.map((c) => c.name) || []} placeholder="Yeni gider türü, ör. Yakıt"
      onAdd={async (name) => { await api.post('/expense-categories', { name: name.trim() }); reload(); }} />
  );
}

function VaccineSettings() {
  const { vaccineList, reloadLists } = useAnimals();
  const [name, setName] = useState('');
  const [repeatDays, setRepeatDays] = useState('365');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    try {
      await api.post('/vaccine-types', { name: name.trim(), repeatDays: repeatDays || null });
      setName('');
      reloadLists();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className={ui.card}>
      <h2>Aşı türleri</h2>
      <p className={ui.muted}>Tekrar süresi yazarsanız bir sonraki aşı tarihi kendiliğinden hesaplanır.</p>
      <div className={ui.tagList}>
        {vaccineList.map((v) => (
          <span key={v.id} className={ui.tag}>
            {v.name}{v.repeat_interval_days ? ` · ${v.repeat_interval_days} günde bir` : ''}
          </span>
        ))}
      </div>
      <form className={ui.inlineForm} onSubmit={handleSubmit}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Yeni aşı, ör. Karma aşı" aria-label="Yeni aşı adı" />
        <input type="number" min="1" value={repeatDays} onChange={(e) => setRepeatDays(e.target.value)}
          aria-label="Kaç günde bir" placeholder="Kaç günde bir" style={{ flex: '0 1 140px' }} />
        <button type="submit" className={ui.primaryButton} disabled={!name.trim()}>Ekle</button>
      </form>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </section>
  );
}

// Which vaccines each species must have. The Health page lists animals still missing one.
function RequiredVaccineSettings() {
  const { animals, speciesList, vaccineList, requiredFor, setRequiredVaccines } = useAnimals();
  const [error, setError] = useState('');
  // Species with animals first; the rest are rarely needed
  const used = speciesList.filter((s) => animals.some((a) => a.species === s));

  async function toggle(species, vaccine) {
    const current = requiredFor(species);
    const next = current.includes(vaccine) ? current.filter((v) => v !== vaccine) : [...current, vaccine];
    setError('');
    try {
      await setRequiredVaccines(species, next);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className={ui.card}>
      <h2>Zorunlu aşılar</h2>
      <p className={ui.muted}>
        Her tür için hangi aşıların zorunlu olduğunu seçin. Aşı ve sağlık sayfası, bu aşılardan hiç yapılmamış olanları gösterir.
        (Kedi ve köpeklerde kuduz aşısı yasal olarak zorunludur.)
      </p>
      {(used.length ? used : speciesList).map((species) => {
        const chosen = requiredFor(species);
        const options = vaccineList.filter((v) => !v.species || v.species === species).map((v) => v.name);
        return (
          <div key={species} className={ui.field}>
            {species}
            <div className={ui.tagList} role="group" aria-label={`${species} için zorunlu aşılar`}>
              {options.map((v) => (
                <button key={v} type="button" aria-pressed={chosen.includes(v)} onClick={() => toggle(species, v)}
                  className={chosen.includes(v) ? ui.tagOn : ui.tagButton}>
                  {chosen.includes(v) ? '✓ ' : ''}{v}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      {error && <p className={ui.error} role="alert">{error}</p>}
    </section>
  );
}

// KVKK: a person asks the shelter to delete their data. Found by phone, then anonymized.
// Old data is also deleted automatically (see the aydınlatma metni on the public site).
function PrivacySettings() {
  const [phone, setPhone] = useState('');
  const [found, setFound] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function search(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      setFound(await api.post('/privacy/search', { phone }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function erase(person) {
    if (!window.confirm(`${person.fullName} adlı kişinin adı ve telefonu kalıcı olarak silinecek. Bu geri alınamaz. Devam edilsin mi?`)) return;
    setError('');
    try {
      await api.post(`/privacy/contacts/${person.id}/erase`);
      setFound((list) => list.filter((p) => p.id !== person.id));
      setMessage('Kişinin bilgileri silindi. Kayıtlarda artık "Silinmiş kişi" görünür.');
    } catch (err) {
      setError(err.message);
    }
  }

  const summary = (p) => [
    p.applications && `${p.applications} başvuru`, p.adoptions && `${p.adoptions} sahiplendirme`,
    p.rescueReports && `${p.rescueReports} ihbar`, p.donations && `${p.donations} bağış`,
  ].filter(Boolean).join(', ') || 'kayıt yok';

  return (
    <section className={ui.card}>
      <h2>Kişisel veri silme talebi (KVKK)</h2>
      <p className={ui.muted}>
        Biri bilgilerinin silinmesini isterse telefon numarasıyla bulun ve silin. Reddedilen başvurular 6 ay,
        kapanan ihbarlar 1 yıl sonra zaten kendiliğinden silinir.
      </p>
      <form className={ui.inlineForm} onSubmit={search} noValidate>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xx xxx xx xx" aria-label="Telefon numarası" />
        <button type="submit" className={ui.secondaryButton}>Bul</button>
      </form>
      {found && found.length === 0 && <p className={ui.muted}>Bu numarayla kayıtlı kişi yok.</p>}
      {found?.length > 0 && (
        <ul className={ui.list}>
          {found.map((p) => (
            <li key={p.id} className={ui.item}>
              <span className={ui.grow}><strong>{p.fullName}</strong><span className={ui.muted}>{summary(p)}</span></span>
              <button type="button" className={ui.dangerButton} onClick={() => erase(p)}>Bilgilerini sil</button>
            </li>
          ))}
        </ul>
      )}
      {message && <p className={ui.success} role="status">{message}</p>}
      {error && <p className={ui.error} role="alert">{error}</p>}
    </section>
  );
}

// ---- Staff accounts (admin only) ----
const ROLE_BY_LABEL = Object.fromEntries(Object.entries(ROLE_LABELS).map(([code, label]) => [label, code]));

function StaffSettings() {
  const { user } = useAuth();
  const { data: users, reload } = useApi('/users');
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function toggleActive(u) {
    setError('');
    try {
      await api.patch(`/users/${u.id}/active`, { isActive: !u.isActive });
      setMessage(u.isActive ? `${u.fullName} artık giriş yapamaz.` : `${u.fullName} tekrar giriş yapabilir.`);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className={ui.card}>
      <div className={ui.header}>
        <div>
          <h2>Çalışanlar</h2>
          <p className={ui.muted}>Her çalışan kendi telefonu ve şifresiyle girer. Ayrılan birinin girişini buradan kapatın.</p>
        </div>
        {!showForm && <button type="button" className={ui.smallButton} onClick={() => setShowForm(true)}>+ Çalışan ekle</button>}
      </div>
      {showForm && (
        <StaffForm onCancel={() => setShowForm(false)}
          onSaved={(text) => { setShowForm(false); setMessage(text); reload(); }} />
      )}
      {message && <p className={ui.success} role="status">{message}</p>}
      {error && <p className={ui.error} role="alert">{error}</p>}
      <ul className={ui.list}>
        {users?.map((u) => (
          <li key={u.id} className={ui.item}>
            <span className={ui.grow}>
              <strong>{u.fullName}{u.id === user.id ? ' (siz)' : ''}</strong>
              <span className={ui.muted}>{u.phone} · {ROLE_LABELS[u.role]}</span>
            </span>
            {!u.isActive && <span className={ui.badge}>Girişi kapalı</span>}
            {u.id !== user.id && (
              <button type="button" className={`${ui.smallButton} ${u.isActive ? ui.dangerButton : ''}`} onClick={() => toggleActive(u)}>
                {u.isActive ? 'Girişi kapat' : 'Girişi aç'}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function StaffForm({ onCancel, onSaved }) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('Çalışan');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    try {
      await api.post('/users', { fullName, phone, role: ROLE_BY_LABEL[role], password });
      onSaved(`${fullName} eklendi. Geçici şifreyi kendisine söyleyin; ilk girişte kendi şifresini belirleyecek.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className={ui.card} onSubmit={handleSubmit} noValidate>
      <div className={ui.row}>
        <label className={ui.field}>Adı soyadı
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="off" />
        </label>
        <label className={ui.field}>Telefon
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xx xxx xx xx" />
        </label>
      </div>
      <div className={ui.field}>Görevi
        <ChoiceChips label="Görev" options={Object.values(ROLE_LABELS)} value={role} onChange={setRole} />
      </div>
      <label className={ui.field}>Geçici şifre
        <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="En az 8 karakter" autoComplete="off" />
      </label>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.actions}>
        <button type="button" className={ui.secondaryButton} onClick={onCancel}>Vazgeç</button>
        <button type="submit" className={ui.primaryButton}>Ekle</button>
      </div>
    </form>
  );
}

function MyPassword() {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <section className={ui.card}>
      <h2>Şifrem</h2>
      {done && <p className={ui.success} role="status">Şifreniz değiştirildi.</p>}
      {open
        ? <ChangePasswordPage onDone={() => { setOpen(false); setDone(true); }} />
        : <button type="button" className={ui.smallButton} onClick={() => { setOpen(true); setDone(false); }}>Şifremi değiştir</button>}
    </section>
  );
}
