// Public home page: animals waiting for a home, how to donate, how to volunteer
import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { displayName, facts, speciesEmoji, prettyIban, internationalPhone, socialLinks } from '../../utils/publicText.js';
import s from './public.module.css';

const NEEDS = [
  { icon: '🥣', title: 'Mama', tint: s.tintYellow },
  { icon: '💉', title: 'Aşı ve ilaç', tint: s.tintGreen },
  { icon: '🩺', title: 'Veteriner masrafları', tint: s.tintBlue },
  { icon: '✂️', title: 'Kısırlaştırma', tint: s.tintPink },
];
const VOLUNTEER = ['🐾 Köpeklerle ilgilenmek', '🧹 Temizlik ve mama dağıtımı', '🚗 Veterinere taşıma', '🏠 Geçici yuva'];
const TINTS = [s.tintYellow, s.tintPink, s.tintBlue, s.tintGreen];

export default function HomePage() {
  const site = useOutletContext();
  const socials = socialLinks(site);
  const adoption = site?.showAdoption !== false;
  const { data: animals } = useApi('/public/animals');
  const heroPhoto = animals?.find((a) => a.photos.length > 0)?.photos[0];
  // The animal list stays closed so the page is short; a button opens it
  const [showAll, setShowAll] = useState(false);
  const visibleAnimals = showAll ? animals : [];
  const animalCount = animals?.length ?? 0;

  return (
    <>
      <section className={s.hero}>
        <div className={s.heroText}>
          {adoption ? (
            <>
              <span className={s.kicker}>🐾 Sahiplen, mutlu et</span>
              <h1>Bir dost seni bekliyor!</h1>
              <p>
                Barınağımızdaki tüylü dostlarımız sıcak bir yuva arıyor. Sahiplenemesen bile mama, aşı ya da
                biraz zamanınla onlara destek olabilirsin.
              </p>
            </>
          ) : (
            <>
              <span className={s.kicker}>🐾 Birlikte daha güçlüyüz</span>
              <h1>Dostlarımızın sana ihtiyacı var!</h1>
              <p>Barınağımızdaki tüylü dostlarımız için mama, aşı ya da biraz zamanınla destek olabilirsin.</p>
            </>
          )}
          <div className={s.heroButtons}>
            {adoption && <a href="#yuva-arayanlar" className={s.primaryBtn}>Sahiplenmek istiyorum</a>}
            <a href="#destek" className={adoption ? s.secondaryBtn : s.primaryBtn}>Destek olmak istiyorum</a>
          </div>
          {adoption && site && site.adoptedCount > 0 && (
            <p className={s.counter}>💚 Bugüne kadar <strong>{site.adoptedCount}</strong> dostumuz yuvasına kavuştu.</p>
          )}
        </div>
        <div className={s.heroArt}>
          {heroPhoto ? <img src={heroPhoto} alt="Barınağımızdan bir dost" /> : <span aria-hidden="true">🐶🐱</span>}
          <span className={s.bubble}>Merhaba! 👋</span>
        </div>
      </section>

      {adoption && (
      <section id="yuva-arayanlar" className={s.section}>
        <h2>Yuva arayanlar</h2>
        <p className={s.sectionLead}>Birine tıkla, tanış ve başvur. Gönüllülerimiz seni arayıp tanışma ayarlayacak.</p>
        {animals && animals.length === 0 && (
          <div className={s.emptyBox}>
            <span aria-hidden="true">🐾</span>
            <strong>Şu an yuva arayan dostumuz yok</strong>
            <p>Yakında burada olacaklar! Bu arada mama ve aşı desteğiyle barınaktaki dostlarımıza yardım edebilirsin.</p>
          </div>
        )}
        {animalCount > 0 && (
          <div className={s.moreRow}>
            <button type="button" className={showAll ? s.secondaryBtn : s.primaryBtn} onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
              {showAll ? 'Listeyi kapat' : `Yuva arayan dostlarımızı gör (${animalCount}) 🐾`}
            </button>
          </div>
        )}
        <div className={s.grid}>
          {visibleAnimals?.map((a, i) => (
            <Link key={a.id} to={`/hayvan/${a.id}`} className={s.animalCard}>
              <div className={`${s.animalPhoto} ${TINTS[i % TINTS.length]}`}>
                {a.photos[0] ? <img src={a.photos[0]} alt={displayName(a)} loading="lazy" /> : <span aria-hidden="true">{speciesEmoji(a.species)}</span>}
              </div>
              <div className={s.animalBody}>
                <h3>{displayName(a)}</h3>
                <div className={s.facts}>{facts(a).map((f) => <span key={f}>{f}</span>)}</div>
                {a.public_description && <p className={s.teaser}>{a.public_description}</p>}
                <span className={s.meetBtn}>Tanış ve başvur 💛</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      )}

      <section id="destek" className={`${s.section} ${s.band}`}>
        <div className={s.twoCol}>
          <div>
            <h2>Destek ol</h2>
            <p className={s.sectionLead}>Yapacağın her bağış doğrudan mama, aşı ve tedaviye gidiyor.</p>
            {site?.iban ? <IbanBox site={site} /> : (
              <div className={s.ibanBox}><p>Banka bilgilerimiz yakında burada olacak. Şimdilik bizi arayabilirsin.</p></div>
            )}
          </div>
          <div>
            {site?.supplyNeeds?.length > 0 && (
              <div className={s.urgentNeeds}>
                <h3 className={s.smallTitle}>🙏 Şu an ihtiyacımız var</h3>
                <div className={s.needs}>
                  {site.supplyNeeds.map((name) => <span key={name} className={`${s.need} ${s.tintPink}`}>{name}</span>)}
                </div>
                <p className={s.note}>Getirmek ya da göndermek istersen bizi araman yeterli.</p>
              </div>
            )}
            <h3 className={s.smallTitle}>Bağışların neye gidiyor?</h3>
            <div className={s.needs}>
              {NEEDS.map((n) => <span key={n.title} className={`${s.need} ${n.tint}`}>{n.icon} {n.title}</span>)}
            </div>
            <p className={s.note}>Mama, battaniye gibi ayni bağış yapmak istersen bizi araman yeterli.</p>
          </div>
        </div>
      </section>

      <section id="gonullu" className={s.section}>
        <div className={s.volunteer}>
          <div>
            <h2>Gönüllü ol</h2>
            <p className={s.sectionLead}>Gelip bize el verebilirsin. Dışarıdan çok tatlı görünür ama sandığımız kadar kolay değil: emek, sabır ve düzenli zaman ister. Hazırsan bize yaz, sana uygun bir gün ayarlayalım.</p>
            <div className={s.needs}>{VOLUNTEER.map((v) => <span key={v} className={s.needWhite}>{v}</span>)}</div>
          </div>
          {site?.phone && (
            <a className={s.whatsapp} href={`https://wa.me/${internationalPhone(site.phone)}?text=${encodeURIComponent('Merhaba, gönüllü olmak istiyorum 🐾')}`}
              target="_blank" rel="noreferrer">WhatsApp'tan yaz</a>
          )}
        </div>
      </section>

      {(site?.about_text || socials.length > 0) && (
        <section id="hakkimizda" className={s.section}>
          <h2>Biz kimiz?</h2>
          {site.about_text && <p className={s.about}>{site.about_text}</p>}
          {socials.length > 0 && (
            <>
              <p className={s.sectionLead}>Bizi takip et, dostlarımızdan haberdar ol:</p>
              <div className={s.socials}>
                {socials.map((l) => (
                  <a key={l.key} href={l.href} target="_blank" rel="noreferrer" className={s.social}>
                    <span aria-hidden="true">{l.icon}</span> {l.label}
                  </a>
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}

function IbanBox({ site }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(site.iban);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className={s.ibanBox}>
      {site.iban_holder && <><small>Hesap sahibi</small><strong>{site.iban_holder}</strong></>}
      <small>IBAN</small>
      <div className={s.ibanRow}>
        <code>{prettyIban(site.iban)}</code>
        <button type="button" onClick={copy}>{copied ? 'Kopyalandı ✓' : 'Kopyala'}</button>
      </div>
      <p className={s.note}>Açıklamaya "Bağış" yazman yeterli. Teşekkür ederiz! 💚</p>
    </div>
  );
}
