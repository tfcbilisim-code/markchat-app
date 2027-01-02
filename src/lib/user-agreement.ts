/** MarkChat Kullanıcı Üyelik ve Kullanım Sözleşmesi (sürüm 1.0). Shown at the bottom of the web showroom. */
import { AGREEMENT_TRANSLATIONS } from "./user-agreement-translations";
export const AGREEMENT_META = {
  labels: { version: "Sözleşme Sürümü:", effectiveDate: "Yürürlük Tarihi:", platform: "Platform:", serviceArea: "Hizmet Alanı:" },
  title: "KULLANICI ÜYELİK VE KULLANIM SÖZLEŞMESİ",
  version: "1.0",
  effectiveDate: "02.01.2027",
  platform: "Markchat",
  serviceArea: "Sosyal Medya, Oyun ve Dijital İletişim Platformu",
  owner: "MARK SOCİALS İnc,",
};

/** Each article: a heading and its paragraphs; a string array is a bullet list. */
export const AGREEMENT_ARTICLES: { title: string; blocks: (string | string[])[] }[] = [
  {
    "title": "MADDE 1 – TARAFLAR",
    "blocks": [
      "İşbu Kullanıcı Üyelik ve Kullanım Sözleşmesi (“Sözleşme”);",
      "Hizmet Sağlayıcı: [Şirketin Tam Ticari Unvanı]",
      "Marka: Markchat",
      "Şirket Adresi: [Şirket Adresi]",
      "E-posta: [Resmî İletişim E-posta Adresi]",
      "İnternet Sitesi: [Markchat İnternet Sitesi]",
      "ile Markchat platformuna üye olan gerçek kişi (“Kullanıcı”) arasında elektronik ortamda kurulmuştur."
    ]
  },
  {
    "title": "MADDE 2 – SÖZLEŞMENİN KONUSU",
    "blocks": [
      "İşbu sözleşmenin konusu, Markchat tarafından sunulan sosyal medya, oyun toplulukları, mesajlaşma, sesli sohbet, gönderi paylaşımı ve diğer dijital hizmetlerin kullanım şartlarının belirlenmesidir.",
      "Markchat; kullanıcıların dijital ortamda iletişim kurmasını, oyun toplulukları oluşturmasını, içerik paylaşmasını ve çeşitli sosyal etkileşimlerde bulunmasını sağlayan bir platformdur."
    ]
  },
  {
    "title": "MADDE 3 – ÜYELİK VE HESAP GÜVENLİĞİ",
    "blocks": [
      "3.1. Kullanıcı, kayıt sırasında doğru ve güncel bilgiler vermeyi kabul eder.",
      "3.2. Her kullanıcı kendi hesabının güvenliğinden ve hesap üzerinden gerçekleştirilen işlemlerden sorumludur.",
      "3.3. Kullanıcı, hesabını üçüncü kişilere devredemez, satamaz veya kiralayamaz.",
      "3.4. Markchat, sahte hesap, taklit profil, spam ve kötüye kullanım tespit edilmesi durumunda gerekli güvenlik önlemlerini alabilir.",
      "3.5. Kullanıcı, hesabının yetkisiz kişilerce kullanıldığını fark etmesi durumunda Markchat yönetimine bildirimde bulunmalıdır."
    ]
  },
  {
    "title": "MADDE 4 – KULLANICI DAVRANIŞLARI VE YASAKLAR",
    "blocks": [
      "Markchat platformunda aşağıdaki davranışlara izin verilmez:",
      [
        "Hakaret, tehdit, taciz ve zorbalık.",
        "Irkçı, ayrımcı veya nefret içerikli paylaşımlar.",
        "Şiddeti, istismarı veya yasa dışı faaliyetleri teşvik eden içerikler.",
        "Başka kullanıcıların kişisel bilgilerini izinsiz paylaşmak.",
        "Dolandırıcılık, kimlik taklidi ve kötü niyetli bağlantılar paylaşmak.",
        "Virüs, zararlı yazılım veya güvenlik tehdidi oluşturabilecek dosyalar göndermek.",
        "Platformun işleyişini bozacak bot, otomasyon veya saldırı girişimlerinde bulunmak.",
        "Spam, reklam ve izinsiz ticari tanıtım yapmak.",
        "Telif hakkı ve fikrî mülkiyet haklarını ihlal etmek.",
        "Diğer kullanıcıların huzurunu ve platform güvenliğini bozmak."
      ],
      "Markchat, platformun güvenliğini ve kullanıcı deneyimini korumak amacıyla bu davranışlara karşı işlem yapabilir."
    ]
  },
  {
    "title": "MADDE 5 – İÇERİK PAYLAŞIMI VE KULLANICI SORUMLULUĞU",
    "blocks": [
      "5.1. Kullanıcılar; profil fotoğrafı, gönderi, yorum, mesaj ve diğer içeriklerin kendilerine ait olmasından veya bunları paylaşmak için gerekli haklara sahip olmaktan sorumludur.",
      "5.2. Kullanıcı tarafından paylaşılan içeriklerin hukuka uygunluğundan ilgili kullanıcı sorumludur.",
      "5.3. Kullanıcı, Markchat’e yüklediği içeriklerin platform içerisinde görüntülenmesi, saklanması, teknik olarak işlenmesi ve diğer kullanıcılara sunulması için gerekli, hizmetin sunulmasıyla sınırlı kullanım iznini verir.",
      "5.4. Bu izin, kullanıcının içerik üzerindeki mülkiyet ve fikrî haklarını Markchat’e devrettiği anlamına gelmez.",
      "5.5. Markchat, hukuka aykırı olduğu bildirilen veya platform kurallarını ihlal ettiği değerlendirilen içerikleri inceleyebilir, kaldırabilir veya erişimini sınırlandırabilir."
    ]
  },
  {
    "title": "MADDE 6 – MESAJLAŞMA VE SESLİ SOHBET",
    "blocks": [
      "6.1. Markchat üzerinden gerçekleştirilen özel mesajlaşmalar, grup sohbetleri ve sesli sohbet odalarında kullanıcıların yürürlükteki mevzuata uygun hareket etmesi zorunludur.",
      "6.2. Kullanıcılar, diğer kullanıcıları rahatsız edecek, tehdit edecek veya taciz edecek davranışlarda bulunamaz.",
      "6.3. Sesli sohbet özelliklerinin kullanılması sırasında kişilerin izinsiz ses kaydı alınması veya özel görüşmelerinin izinsiz paylaşılması yasaktır.",
      "6.4. Markchat, kullanıcı güvenliği ve platform kurallarının uygulanması amacıyla hukuka uygun, gerekli ve ölçülü moderasyon mekanizmaları kullanabilir.",
      "6.5. Özel mesajların ve sesli iletişimlerin denetlenmesi, kaydedilmesi veya işlenmesi ancak ilgili mevzuata ve platformun ayrıca sunduğu aydınlatma metinlerine uygun şekilde gerçekleştirilebilir."
    ]
  },
  {
    "title": "MADDE 7 – OYUN ODALARI VE TOPLULUKLAR",
    "blocks": [
      "7.1. Kullanıcılar Markchat üzerinden oyun odaları, topluluklar ve etkinlikler oluşturabilir.",
      "7.2. Oda yöneticileri, kendi odalarında düzeni sağlamak amacıyla yetkileri kapsamında kullanıcıları susturabilir, odadan çıkarabilir veya erişimlerini sınırlandırabilir.",
      "7.3. Oda yöneticileri de Markchat’in genel kullanım kurallarına uymak zorundadır.",
      "7.4. Üçüncü taraf oyunlar, sunucular, modlar ve harici hizmetlerden kaynaklanan sorunlarda Markchat’in sorumluluğu ilgili hizmet üzerindeki kontrolü ve yürürlükteki mevzuat çerçevesinde değerlendirilir."
    ]
  },
  {
    "title": "MADDE 8 – MODERASYON VE YAPAY ZEKÂ DENETİMİ",
    "blocks": [
      "8.1. Markchat, platform güvenliğini artırmak amacıyla otomatik sistemler, yapay zekâ destekli moderasyon araçları ve insan moderatörler kullanabilir.",
      "8.2. Bu sistemler; spam, taciz, zararlı içerik, sahte hesap ve platform kurallarına aykırı davranışları tespit etmeye yardımcı olabilir.",
      "8.3. Otomatik sistemler tarafından yapılan tespitler gerektiğinde insan incelemesine tabi tutulabilir.",
      "8.4. Markchat, ihlalin niteliğine göre içerik kaldırma, uyarı verme, geçici kısıtlama veya hesap askıya alma işlemleri uygulayabilir.",
      "8.5. Kullanıcılar, kendileri hakkında alınan moderasyon kararlarına ilişkin Markchat yönetimine itiraz edebilir."
    ]
  },
  {
    "title": "MADDE 9 – HESAP KISITLAMA VE SONLANDIRMA",
    "blocks": [
      "Markchat aşağıdaki durumlarda hesaplara yönelik işlem yapabilir:",
      [
        "Kullanım sözleşmesinin ihlal edilmesi.",
        "Başka kullanıcıların güvenliğinin tehlikeye atılması.",
        "Dolandırıcılık veya kötüye kullanım faaliyetleri.",
        "Platforma yönelik siber saldırı girişimleri.",
        "Sahte hesap veya kimlik taklidi.",
        "Yürürlükteki mevzuata aykırı faaliyetler."
      ],
      "İhlalin ağırlığına göre uyarı, geçici uzaklaştırma, belirli özelliklerin kısıtlanması veya hesabın kalıcı olarak kapatılması uygulanabilir.",
      "Acil güvenlik risklerinde önceden uyarı yapılmaksızın gerekli tedbirler alınabilir.",
      "Kullanıcı, hesabının kapatılmasına ilişkin itirazını resmî destek kanallarından iletebilir."
    ]
  },
  {
    "title": "MADDE 10 – SANAL PARA, TOKEN VE ÜCRETLİ HİZMETLER",
    "blocks": [
      "10.1. Markchat, kullanıcılarına token, dijital öğeler, profil süslemeleri, özel özellikler ve benzeri dijital hizmetler sunabilir.",
      "10.2. Ücretli hizmetlerin fiyatları, kapsamı ve kullanım şartları satın alma öncesinde kullanıcıya bildirilir.",
      "10.3. Sanal para ve dijital öğeler, aksi açıkça belirtilmediği sürece gerçek para veya elektronik para niteliğinde değildir.",
      "10.4. Kullanıcılar, sanal para ve dijital öğeleri yürürlükteki kurallar çerçevesinde kullanabilir.",
      "10.5. Ücretli işlemler, tüketici mevzuatı ve ilgili dijital içerik kurallarına tabidir.",
      "10.6. İade, iptal ve cayma hakları ilgili mevzuat kapsamında değerlendirilir."
    ]
  },
  {
    "title": "MADDE 11 – KİŞİSEL VERİLER VE GİZLİLİK",
    "blocks": [
      "11.1. Markchat, kullanıcıların kişisel verilerini 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) ve ilgili mevzuata uygun şekilde işler.",
      "11.2. Kullanıcıların kişisel verilerinin işlenmesine ilişkin detaylar ayrıca sunulan Gizlilik Politikası ve KVKK Aydınlatma Metni içerisinde açıklanır.",
      "11.3. Kullanıcıların kişisel verileri, hukuki bir sebep bulunmaksızın üçüncü kişilerle paylaşılmaz.",
      "11.4. Kullanıcılar, mevzuat kapsamında sahip oldukları kişisel veri haklarını kullanabilir.",
      "11.5. Kişisel verilerin saklanması, silinmesi, anonimleştirilmesi ve aktarılması ilgili mevzuat doğrultusunda gerçekleştirilir."
    ]
  },
  {
    "title": "MADDE 12 – FİKRÎ MÜLKİYET HAKLARI",
    "blocks": [
      "12.1. Markchat markası, logosu, tasarımları, yazılım altyapısı, arayüzleri ve platforma ait diğer özgün unsurlar ilgili fikrî mülkiyet mevzuatı kapsamında korunur.",
      "12.2. Markchat’e ait içerikler, yazılı izin olmadan kopyalanamaz, çoğaltılamaz, dağıtılamaz veya ticari amaçla kullanılamaz.",
      "12.3. Kullanıcılar, diğer kullanıcıların ve üçüncü kişilerin fikrî mülkiyet haklarına saygı göstermekle yükümlüdür."
    ]
  },
  {
    "title": "MADDE 13 – HİZMETİN DEVAMLILIĞI",
    "blocks": [
      "13.1. Markchat, hizmet kalitesini ve güvenliğini artırmak amacıyla teknik bakım, güncelleme ve geliştirme çalışmaları yapabilir.",
      "13.2. Bu çalışmalar sırasında bazı özellikler geçici olarak kullanılamayabilir.",
      "13.3. Markchat, hizmetin kesintisiz ve hatasız çalışması için makul teknik tedbirleri alır. Ancak internet altyapısı, üçüncü taraf hizmetler ve kontrolü dışındaki teknik aksaklıklardan kaynaklanan kesintiler bakımından yürürlükteki mevzuattan doğan sorumlulukları saklıdır."
    ]
  },
  {
    "title": "MADDE 14 – SORUMLULUK",
    "blocks": [
      "14.1. Kullanıcı, platformu hukuka ve sözleşmeye uygun kullanmayı kabul eder.",
      "14.2. Kullanıcıların kendi aralarındaki iletişim, paylaşımlar ve gerçekleştirdikleri işlemlerden doğan sorumluluk, ilgili mevzuat çerçevesinde değerlendirilir.",
      "14.3. Markchat, kullanıcıların platformda paylaştığı her içeriğin doğruluğunu veya güvenilirliğini garanti etmez.",
      "14.4. İşbu madde, Markchat’in kanundan doğan yükümlülüklerini veya tüketicinin emredici mevzuattan kaynaklanan haklarını ortadan kaldırmaz."
    ]
  },
  {
    "title": "MADDE 15 – SÖZLEŞME DEĞİŞİKLİKLERİ",
    "blocks": [
      "15.1. Markchat, hizmetlerdeki değişiklikler, yeni özellikler ve mevzuat gereklilikleri doğrultusunda sözleşmeyi güncelleyebilir.",
      "15.2. Önemli değişiklikler kullanıcılara uygun iletişim kanalları üzerinden bildirilir.",
      "15.3. Gerekli durumlarda kullanıcılardan güncellenmiş sözleşme için yeniden onay alınır.",
      "15.4. Değişiklikler, yürürlük tarihinden itibaren uygulanır."
    ]
  },
  {
    "title": "MADDE 16 – ÜYELİĞİN SONA ERDİRİLMESİ",
    "blocks": [
      "16.1. Kullanıcı dilediği zaman hesabını kapatma veya üyeliğini sonlandırma talebinde bulunabilir.",
      "16.2. Hesabın kapatılması, kişisel verilerin tamamının derhâl silineceği anlamına gelmez. Yasal saklama yükümlülükleri ve diğer hukuki sebepler kapsamında tutulması gereken veriler ilgili süreler boyunca saklanabilir.",
      "16.3. Üyeliğin sona erdirilmesi, sona erme tarihinden önce doğmuş hukuki yükümlülükleri ortadan kaldırmaz."
    ]
  },
  {
    "title": "MADDE 17 – UYUŞMAZLIKLAR VE UYGULANACAK HUKUK",
    "blocks": [
      "17.1. İşbu sözleşme Türkiye Cumhuriyeti hukukuna tabidir.",
      "17.2. Taraflar arasında doğabilecek uyuşmazlıkların öncelikle dostane yollarla çözülmesi amaçlanır.",
      "17.3. Tüketici işlemlerinden doğan uyuşmazlıklarda, görevli ve yetkili tüketici hakem heyetleri ve tüketici mahkemelerine ilişkin mevzuat hükümleri uygulanır.",
      "17.4. Diğer uyuşmazlıklarda ilgili mevzuat hükümleri geçerlidir."
    ]
  },
  {
    "title": "MADDE 18 – YÜRÜRLÜK VE KABUL",
    "blocks": [
      "18.1. Kullanıcı, Markchat’e kayıt olarak ve işbu sözleşmeyi elektronik ortamda onaylayarak sözleşme hükümlerini kabul eder.",
      "18.2. Kullanıcı, sözleşmeyi inceleme ve erişilebilir bir ortamda saklama imkânına sahiptir.",
      "18.3. İşbu sözleşme, elektronik ortamda onaylandığı tarihte yürürlüğe girer."
    ]
  }
];

export type Agreement = { meta: typeof AGREEMENT_META; articles: typeof AGREEMENT_ARTICLES };

/** The agreement in the chosen language; Turkish is the source and the fallback. */
export function agreementFor(locale: string): Agreement {
  return AGREEMENT_TRANSLATIONS[locale] ?? { meta: AGREEMENT_META, articles: AGREEMENT_ARTICLES };
}
