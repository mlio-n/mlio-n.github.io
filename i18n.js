window.SITE_I18N = {
  tr: {
    metaDescription: 'Muzaffer Sarıarslan | Software Developer. Bilgisayar Mühendisliği 4. sınıf öğrencisi. Backend, mobil ve yapay zeka sistemleri geliştiriyor.',
    skip: 'İçeriğe geç',
    status: '2027 bahar stajına açık',
    nav: {
      projects: 'Projeler',
      life: 'Yaşam',
      stack: 'Ekosistem',
      contact: 'İletişim'
    },
    langToggle: 'EN',
    langTarget: 'en',
    langAria: 'Switch language to English',
    aria: {
      home: 'Muzaffer Sarıarslan ana sayfa',
      nav: 'Ana menü',
      directory: 'Proje dizini',
      tagsBurner: 'Burner-Key teknolojileri',
      tagsBistai: 'BISTAI teknolojileri',
      tagsFleet: 'Smart Fleet teknolojileri',
      tagsTurtle: 'TurtleFace-ID teknolojileri',
      manifesto: 'Mühendislik yaklaşımı ve mimari ilkeler',
      footerNav: 'Alt bağlantılar'
    },
    hero: {
      title: 'Proxy sistemleri, mobil ve yapay zeka',
      leadBefore: 'Backend, mobil ve ',
      leadMark: 'yapay zeka sistemleri',
      leadAfter: ' geliştiren Bilgisayar Mühendisliği 4. sınıf öğrencisi.',
      ctaProjects: 'Projeleri incele',
      ctaContact: 'İletişime geç',
      dirName: 'Proje dizini',
      b2bTitle: 'Vira Motor · B2B Bayi Portalı',
      b2bMeta: 'Bayi ve merkez rollerini demoda dene',
      dirRole: 'Beş güncel mühendislik projesi',
      cvShort: 'Özgeçmiş',
      dirBurnerMeta: 'Bütçe limitli LLM reverse proxy geçidi',
      dirBistaiTitle: 'BISTAI ve Paper Trading API',
      dirBistaiMeta: 'Android terminali ve .NET 10 muhasebe servisi',
      dirFleetMeta: 'Genetik algoritma ile kurye rota optimizasyonu',
      dirTurtleMeta: 'Siamese Network ve FAISS görüntü tanıma'
    },
    projects: {
      b2bSummary: 'Bayi olarak motosiklet siparişi verin, merkezden onaylayıp sevk edin. Teslim aldığınız aracı şasi numarasıyla satış ve serviste takip edin.',
      b2bNote: 'Örnek verilerle çalışır. İşlemler yalnızca bu tarayıcıda saklanır.',
      b2bOpen: 'B2B demosunu aç →',
      heading: 'Beş güncel proje',
      burnerSummary: 'Gerçek LLM anahtarlarını paylaşmadan bütçe, süre ve istek limitli geçici anahtarlar üreten tek süreçli reverse proxy.',
      burnerNotes: 'SQLite WAL atomik rezervasyonlarıyla yarış durumlarını önler; SSE akışı sırasında Kill Switch ile bağlantıyı anında keser. İlk olarak 4 kişilik bir hackathon projesi olarak doğdu; etkinlik sonrası potansiyelini görüp geliştirmeyi sürdürdük.',
      roleLabel: '4 kişilik ekipteki rol',
      burnerRole: 'Proje Sahibi & Lead: Reverse proxy motoru, auth, çekirdek mimari, CI/Docker',
      repoGithub: 'GitHub deposu',
      proxyTitle: 'Burner-Key geçit simülasyonu',
      proxySimNote: 'Simülasyon verisi',
      proxyLegend: 'Geçit senaryoları',
      proxyOk: 'Akış aktif',
      proxyCap: 'Bütçe sınırı',
      proxyKill: 'Kill switch',
      meterSpent: 'Harcanan (sim.)',
      meterTtl: 'Süre (sim.)',
      meterState: 'Durum',
      bistaiTitle: 'BISTAI ve Paper Trading API',
      bistaiSummary: 'Borsa İstanbul verilerini BYOK (kendi API anahtarını getir) mimarisiyle yapay zeka analizine bağlayan Android terminali ve çift kayıtlı muhasebe mikroservisi.',
      bistaiNotes: 'Jetpack Compose istemcisinde kullanıcılar kendi portföyünü girip takip eder, kendi API anahtarıyla analiz çalıştırır; .NET 10 ve PostgreSQL servisi idempotent uç noktalarla sanal TRY emirlerini işler.',
      fleetSummary: 'Yük bağımlı genetik algoritma ve OSRM yol ağları üzerinde çalışan kurye rota optimizasyonu paneli.',
      fleetNotes: 'Nominatim ile adresleri çözümler, Shapely ile coğrafi anomalileri ayıklar ve OX1 ile 2-Opt operatörleriyle rotayı sıralar.',
      turtleSummary: 'Deniz kaplumbağalarını göz çevresi (post-ocular) pul desenlerinden bireysel olarak tanıyan yapay zeka kimlik eşleştirme hattı.',
      turtleNotes: 'FaceDetector, ScuteExtractor, SiameseNetwork, IdentityMatcher ve TurtleDatabase bileşenleriyle SOLID mimaride kurgulandı; etkileşimli Streamlit demo arayüzü içerir.'
    },
    proxyStates: {
      ok: {
        badge: 'HTTP 200',
        lines: [
          'POST /v1/chat/completions',
          'Authorization: Bearer brk_live_7c91a4',
          'SQLite WAL: BEGIN IMMEDIATE -> $0.04 ayrıldı',
          'SSE akışı: açık (OpenRouter / Gemini / Claude)'
        ],
        spentBase: 1.42,
        ttlSec: 860,
        ttlFmt: '14 dk 20 sn',
        state: 'İletiliyor'
      },
      cap: {
        badge: 'HTTP 402',
        lines: [
          'POST /v1/chat/completions',
          'Authorization: Bearer brk_live_7c91a4',
          'SQLite WAL: limit kontrolü -> bütçe doldu',
          'Hata: budget_exceeded (üst sağlayıcıya çıkılmadı)'
        ],
        spentBase: 5.00,
        ttlSec: 552,
        ttlFmt: '09 dk 12 sn',
        state: 'Reddedildi'
      },
      kill: {
        badge: 'HTTP 403',
        lines: [
          'POST /v1/chat/completions (stream: true)',
          'Authorization: Bearer brk_live_7c91a4',
          'Kill Switch sinyali algılandı -> aktif SSE kesildi',
          'Hata: key_revoked (anında iptal)'
        ],
        spentBase: 2.18,
        ttlSec: 0,
        ttlFmt: 'İptal edildi',
        state: 'Durduruldu'
      }
    },
    manifesto: {
      head: 'Ortaokulda C ile başladı, bugün atomik ve ölçülebilir servisler kuruyor.',
      fig1: 'HTML ve C',
      cap1: 'Ortaokulda başlayan ilk sistem temeli',
      fig2: 'WAL ve ACID',
      cap2: 'Atomik SQLite ve çift kayıtlı PostgreSQL defteri',
      fig3: 'CVRP ve FAISS',
      cap3: 'Genetik rota çözücüsü ve Siamese vektör arama'
    },
    life: {
      photoAlt: 'Karanlık kabinde dijital mikser üzerinde çalışan eller',
      caption: 'Karanlık kabinde canlı mikser kontrolü ve frekans dengesi.',
      heading: 'Antrenman, kitap ve mikser',
      lead: 'Yazılım temposunu üç sabit alışkanlıkla dengeliyorum.',
      dt1: 'Ağırlık antrenmanı',
      dd1: 'Programlı serbest ağırlık ve kuvvet idmanları.',
      dt2: 'Felsefe ve klasikler',
      dd2: 'Düşünce tarihi incelemeleri ve klasik romanlar.',
      dt3: 'DJ miksajı',
      dd3: 'BPM eşleme, EQ geçişleri ve set kurgusu.'
    },
    stack: {
      heading: 'Kullandığım dört teknoloji',
      lead: 'Projeleri taşıyan dil ve çerçeveler.',
      h1: 'Python ve FastAPI',
      p1: 'Asenkron API geçitleri, SSE kontrolü, genetik çözücüler ve derin öğrenme servisleri.',
      h2: 'Kotlin ve Compose',
      p2: 'Veri odaklı yerel Android uygulamaları ve LLM destekli mobil arayüzler.',
      h3: 'C# ve .NET 10',
      p3: 'Katmanlı mimari, çift kayıtlı finansal muhasebe modelleri, EF Core ve PostgreSQL.',
      h4: 'React ve TypeScript',
      p4: 'GIS anomali ekranları, operasyon panelleri ve tip güvenli istemci mimarileri.'
    },
    contact: {
      heading: '2027 bahar stajı ve iletişim',
      lead: 'Gerçek katkı sunabileceğim staj ve iş birlikleri için ulaşabilirsiniz.',
      cvBtn: 'CV indir (PDF)',
      emailLabel: 'Doğrudan e-posta',
      emailSend: 'E-posta gönder',
      copy: 'Kopyala',
      copied: 'Kopyalandı',
      githubLabel: 'Kod ve açık kaynak',
      githubBtn: 'GitHub profilini aç',
      linkedinLabel: 'Profesyonel ağ',
      linkedinBtn: 'LinkedIn üzerinden yaz',
      formHeading: 'Doğrudan mesaj gönder',
      formLead: 'Staj fırsatları, proje fikirleri veya teknik iş birlikleri için formu doldurabilirsiniz.',
      metaPeriodLabel: 'Staj dönemi',
      metaPeriodVal: '15 Şubat – 13 Haziran 2027 (İşletmede Mesleki Eğitim)',
      nameLabel: 'Ad Soyad',
      namePlaceholder: 'Adınız ve soyadınız',
      emailFieldLabel: 'E-posta',
      emailPlaceholder: 'ornek@eposta.com',
      messageLabel: 'Mesaj',
      messagePlaceholder: 'Kısaca konudan bahsedin...',
      submit: 'Mesaj gönder',
      sending: 'Gönderiliyor…',
      success: 'Mesajınız iletildi. En kısa sürede dönüş yapacağım.',
      error: 'Mesaj gönderilemedi. Lütfen doğrudan e-posta ile ulaşın.',
      invalidName: 'Lütfen adınızı ve soyadınızı girin.',
      invalidEmail: 'Lütfen geçerli bir e-posta adresi girin.',
      invalidMessage: 'Lütfen mesaj alanını doldurun.'
    },
    footer: {
      email: 'E-posta',
      cv: 'Özgeçmiş'
    }
  },
  en: {
    metaDescription: 'Junior software developer and 4th-year Computer Engineering student Muzaffer Sarıarslan. Building backend, mobile, and AI-integrated systems.',
    skip: 'Skip to content',
    status: 'Open for Spring 2027 Internship',
    nav: {
      projects: 'Projects',
      life: 'Life',
      stack: 'Stack',
      contact: 'Contact'
    },
    langToggle: 'TR',
    langTarget: 'tr',
    langAria: 'Dili Türkçeye çevir',
    aria: {
      home: 'Muzaffer Sarıarslan home',
      nav: 'Primary navigation',
      directory: 'Project directory',
      tagsBurner: 'Burner-Key technologies',
      tagsBistai: 'BISTAI technologies',
      tagsFleet: 'Smart Fleet technologies',
      tagsTurtle: 'TurtleFace-ID technologies',
      manifesto: 'Engineering philosophy and architectural principles',
      footerNav: 'Footer links'
    },
    hero: {
      title: 'Proxy systems, mobile and AI',
      leadBefore: 'Junior software developer (4th-year CS student) building backend, mobile, and ',
      leadMark: 'AI-integrated systems',
      leadAfter: '.',
      ctaProjects: 'Explore projects',
      ctaContact: 'Get in touch',
      dirName: 'Project directory',
      b2bTitle: 'Vira Motor · B2B Dealer Portal',
      b2bMeta: 'Try the dealer and distributor demo in Turkish',
      dirRole: 'Five recent engineering builds',
      cvShort: 'Resume',
      dirBurnerMeta: 'Budget-capped LLM API reverse proxy gateway',
      dirBistaiTitle: 'BISTAI & Paper Trading API',
      dirBistaiMeta: 'Android terminal and .NET 10 double-entry ledger service',
      dirFleetMeta: 'Genetic algorithm courier route optimization',
      dirTurtleMeta: 'Siamese Network and FAISS visual recognition'
    },
    projects: {
      b2bSummary: 'Order motorcycles as a dealer, then approve and ship the order as a distributor. Track each bike by VIN from delivery through sale and service.',
      b2bNote: 'The demo uses sample data and saves changes in this browser only.',
      b2bOpen: 'Open B2B demo (Turkish) →',
      heading: 'Five recent projects',
      burnerSummary: 'Single-process reverse proxy minting temporary, budget- and rate-capped LLM API keys without exposing master credentials.',
      burnerNotes: 'Prevents race conditions with SQLite WAL atomic reservations and cuts active SSE streams immediately on Kill Switch. Started as a 4-person hackathon idea and evolved into an ongoing production build.',
      roleLabel: 'Role in 4-person team',
      burnerRole: 'Creator & Tech Lead: Reverse proxy engine, auth, core architecture, CI/Docker',
      repoGithub: 'GitHub repository',
      proxyTitle: 'Burner-Key gateway simulation',
      proxySimNote: 'Simulated telemetry',
      proxyLegend: 'Gateway scenarios',
      proxyOk: 'Stream active',
      proxyCap: 'Budget cap',
      proxyKill: 'Kill switch',
      meterSpent: 'Spent (sim.)',
      meterTtl: 'TTL (sim.)',
      meterState: 'Status',
      bistaiTitle: 'BISTAI & Paper Trading API',
      bistaiSummary: 'Borsa İstanbul Android terminal pairing BYOK (Bring Your Own Key) AI analysis and personal portfolio tracking with a double-entry ledger microservice.',
      bistaiNotes: 'Users manage their own portfolios and run AI analysis with their own API keys in Jetpack Compose, backed by a .NET 10 and PostgreSQL service with ACID locking and idempotent TRY order endpoints.',
      fleetSummary: 'Courier delivery route optimization and GIS anomaly dashboard built on a load-dependent genetic algorithm and OSRM road networks.',
      fleetNotes: 'Geocodes addresses via Nominatim, screens spatial anomalies with Shapely, and sequences routes using OX1 crossover and 2-Opt mutation.',
      turtleSummary: 'Computer vision pipeline identifying individual sea turtles from post-ocular facial scute patterns.',
      turtleNotes: 'Engineered with SOLID modules (FaceDetector, ScuteExtractor, SiameseNetwork, IdentityMatcher, TurtleDatabase) and an interactive Streamlit demo interface.'
    },
    proxyStates: {
      ok: {
        badge: 'HTTP 200',
        lines: [
          'POST /v1/chat/completions',
          'Authorization: Bearer brk_live_7c91a4',
          'SQLite WAL: BEGIN IMMEDIATE -> $0.04 reserved',
          'SSE stream: open (OpenRouter / Gemini / Claude)'
        ],
        spentBase: 1.42,
        ttlSec: 860,
        ttlFmt: '14m 20s',
        state: 'Forwarding'
      },
      cap: {
        badge: 'HTTP 402',
        lines: [
          'POST /v1/chat/completions',
          'Authorization: Bearer brk_live_7c91a4',
          'SQLite WAL: cap check -> budget exhausted',
          'Error: budget_exceeded (upstream not called)'
        ],
        spentBase: 5.00,
        ttlSec: 552,
        ttlFmt: '09m 12s',
        state: 'Rejected'
      },
      kill: {
        badge: 'HTTP 403',
        lines: [
          'POST /v1/chat/completions (stream: true)',
          'Authorization: Bearer brk_live_7c91a4',
          'Kill Switch signal -> active SSE terminated',
          'Error: key_revoked (instant revocation)'
        ],
        spentBase: 2.18,
        ttlSec: 0,
        ttlFmt: 'Revoked',
        state: 'Halted'
      }
    },
    manifesto: {
      head: 'Started with C in middle school, now engineering atomic and scalable services.',
      fig1: 'HTML & C',
      cap1: 'Early systems foundation started in middle school',
      fig2: 'WAL & ACID',
      cap2: 'Atomic SQLite reservations and double-entry PostgreSQL ledgers',
      fig3: 'CVRP & FAISS',
      cap3: 'Genetic route solvers and Siamese vector matching'
    },
    life: {
      photoAlt: 'Hands operating a digital mixer in a dark booth',
      caption: 'Live digital mixer control and frequency balance in a dark booth.',
      heading: 'Training, books and mixer',
      lead: 'Balancing intensive engineering work with three steady habits.',
      dt1: 'Strength training',
      dd1: 'Structured free-weight and resistance workouts.',
      dt2: 'Philosophy & classics',
      dd2: 'History of thought and classical literature reading.',
      dt3: 'DJ mixing',
      dd3: 'BPM matching, EQ transitions, and live set crafting.'
    },
    stack: {
      heading: 'Four technologies I use',
      lead: 'Core languages and frameworks powering these systems.',
      h1: 'Python & FastAPI',
      p1: 'Async API gateways, SSE stream control, genetic solvers, and deep learning services.',
      h2: 'Kotlin & Compose',
      p2: 'Data-driven native Android applications and LLM-assisted mobile interfaces.',
      h3: 'C# & .NET 10',
      p3: 'Layered architecture, double-entry financial ledger models, EF Core, and PostgreSQL.',
      h4: 'React & TypeScript',
      p4: 'GIS anomaly interfaces, operations dashboards, and type-safe web clients.'
    },
    contact: {
      heading: 'Spring 2027 internship & contact',
      lead: 'Reach out for challenging engineering internships, ideas, or collaborations.',
      cvBtn: 'Download CV (PDF)',
      emailLabel: 'Direct email',
      emailSend: 'Send email',
      copy: 'Copy',
      copied: 'Copied',
      githubLabel: 'Code & open source',
      githubBtn: 'Open GitHub profile',
      linkedinLabel: 'Professional network',
      linkedinBtn: 'Message on LinkedIn',
      formHeading: 'Send a direct message',
      formLead: 'Use the form below for internship roles, project ideas, or collaborations.',
      metaPeriodLabel: 'Internship period',
      metaPeriodVal: 'Feb 15 – Jun 13, 2027 (Vocational Training / Co-op)',
      nameLabel: 'Full Name',
      namePlaceholder: 'Your name',
      emailFieldLabel: 'Email',
      emailPlaceholder: 'you@example.com',
      messageLabel: 'Message',
      messagePlaceholder: 'Briefly describe what you have in mind...',
      submit: 'Send message',
      sending: 'Sending…',
      success: 'Message sent. I will get back to you soon.',
      error: 'Could not send message. Please email me directly instead.',
      invalidName: 'Please enter your full name.',
      invalidEmail: 'Please enter a valid email address.',
      invalidMessage: 'Please write a message.'
    },
    footer: {
      email: 'Email',
      cv: 'Resume'
    }
  }
};
