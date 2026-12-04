// KVKK aydınlatma metni (privacy notice, KVKK Art. 10).
// The shelter can paste its own lawyer-checked text in Settings; until then this template is
// filled with the shelter's details from Settings. The storage periods match privacy.service.js.
import { useOutletContext } from 'react-router-dom';
import { prettyPhone } from '../../utils/publicText.js';
import s from './public.module.css';

export default function PrivacyPage() {
  const site = useOutletContext();
  if (!site) return <section className={s.section}><p>Yükleniyor… 🐾</p></section>;
  const name = site.name || 'Derneğimiz';
  const address = [site.address, site.district, site.city].filter(Boolean).join(', ');

  return (
    <section className={s.section}>
      <h1>Kişisel verilerin korunması hakkında aydınlatma metni</h1>
      {site.kvkk_text ? <div className={s.about}>{site.kvkk_text}</div> : (
        <div className={s.legal}>
          <p>
            6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) uyarınca, kişisel verileriniz veri sorumlusu
            sıfatıyla <strong>{name}</strong> tarafından aşağıda anlatılan şekilde işlenir.
          </p>

          <h2>Veri sorumlusu</h2>
          <p>
            {name}
            {address && <><br />Adres: {address}</>}
            {site.phone && <><br />Telefon: {prettyPhone(site.phone)}</>}
          </p>

          <h2>Hangi bilgilerinizi işliyoruz?</h2>
          <ul>
            <li><strong>Sahiplendirme başvurusu:</strong> adınız soyadınız, telefon numaranız ve kendiniz hakkında yazdıklarınız.</li>
            <li><strong>İhbar:</strong> adınız soyadınız, telefon numaranız, hayvanın bulunduğu yerin tarifi ve “Konumumu ekle” düğmesine basarsanız o anki konumunuz.</li>
            <li><strong>Bağış:</strong> havale açıklamasına ya da bize ilettiğiniz bilgilere yazdığınız adınız ve bağış tutarı.</li>
          </ul>

          <h2>Ne amaçla ve hangi hukuki sebeple?</h2>
          <ul>
            <li>Sahiplendirme başvurunuzu değerlendirmek, sizinle görüşmek ve sahiplendirme sürecini yürütmek (KVKK m. 5/2-c: bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması).</li>
            <li>İhbar ettiğiniz hayvana ulaşmak ve gerekirse sizi arayıp yeri sormak (KVKK m. 5/2-f: veri sorumlusunun meşru menfaati).</li>
            <li>Bağışları kayda almak ve dernekler mevzuatı ile vergi mevzuatından doğan kayıt yükümlülüklerini yerine getirmek (KVKK m. 5/2-ç: hukuki yükümlülük).</li>
          </ul>
          <p>Bu işlemler için ayrıca açık rızanız istenmez. Bilgileriniz reklam ya da pazarlama için kullanılmaz.</p>

          <h2>Bilgileriniz nasıl toplanıyor?</h2>
          <p>Bu sitedeki formları doldurduğunuzda elektronik ortamda, bizi aradığınızda ise gönüllülerimizin kaydı ile toplanır.</p>

          <h2>Kimlerle paylaşılıyor?</h2>
          <p>
            Bilgileriniz sitede yayınlanmaz ve üçüncü kişilere satılmaz ya da verilmez. Yalnızca derneğimizin yetkili
            gönüllüleri görebilir. Kanunen zorunlu olduğunda yetkili kamu kurum ve kuruluşlarıyla paylaşılabilir.
            Kayıtlar, sitenin çalıştığı sunucu (barındırma) hizmetinde saklanır.
          </p>

          <h2>Ne kadar süre saklanıyor?</h2>
          <ul>
            <li>Sonuçlanmayan ya da reddedilen sahiplendirme başvuruları: karardan 6 ay sonra adınız, telefonunuz ve yazdıklarınız silinir.</li>
            <li>İhbarlar: ihbar kapandıktan 1 yıl sonra adınız ve telefonunuz silinir.</li>
            <li>Sahiplendirme yapılan kişiler: sahiplendirilen hayvanın takibi sürdüğü müddetçe saklanır.</li>
            <li>Bağış kayıtları: ilgili mevzuatın öngördüğü süre boyunca saklanır.</li>
          </ul>
          <p>Süresi dolan bilgiler sistem tarafından her gün otomatik olarak silinir.</p>

          <h2>Haklarınız (KVKK m. 11)</h2>
          <p>Bize başvurarak şunları isteyebilirsiniz:</p>
          <ul>
            <li>Kişisel verilerinizin işlenip işlenmediğini öğrenmek, işlenmişse bilgi istemek,</li>
            <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenmek,</li>
            <li>Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilmek,</li>
            <li>Eksik veya yanlış işlenmişse düzeltilmesini istemek,</li>
            <li>Silinmesini veya yok edilmesini istemek,</li>
            <li>Düzeltme ve silme işlemlerinin, bilgilerin aktarıldığı üçüncü kişilere bildirilmesini istemek,</li>
            <li>Yalnızca otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuç çıkmasına itiraz etmek,</li>
            <li>Kanuna aykırı işlenmesi sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etmek.</li>
          </ul>

          <h2>Nasıl başvurabilirsiniz?</h2>
          <p>
            Taleplerinizi, kimliğinizi gösteren bilgilerle birlikte yazılı olarak{address ? ` yukarıdaki adrese` : ''} iletebilir
            ya da Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ'de sayılan diğer yollarla gönderebilirsiniz.
            {site.phone && ` Sorularınız için ${prettyPhone(site.phone)} numarasından bize ulaşabilirsiniz.`} Başvurunuz en geç
            30 gün içinde ücretsiz olarak yanıtlanır.
          </p>

          <h2>Çerezler</h2>
          <p>
            Bu site ziyaretçileri izlemek ya da reklam göstermek için çerez kullanmaz. Yalnızca gönüllülerin panele
            giriş yaptığında oturumu açık tutmak için zorunlu bir çerez kullanılır.
          </p>
        </div>
      )}
    </section>
  );
}
