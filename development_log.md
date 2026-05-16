# Vision: Study Assistant & Career Advisor - Development Log & Viva Preparation Guide

Bu doküman, projenin geliştirme aşamalarını detaylandırmak ve özellikle **Viva (Sözlü Savunma) sınavınızda** projeyi teknik olarak açıklayabilmeniz için bir rehber niteliğinde hazırlanmıştır.

---

## Aşama 1: Frontend (Kullanıcı Arayüzü) ve Yönlendirme İskeleti - [TAMAMLANDI]

Bu aşamada uygulamanın kullanıcıyla etkileşime gireceği görsel arayüzü (Client-Side) inşa ettik.

### 1. Kullanılan Teknolojiler ve Nedenleri
* **React.js:** Kullanıcı arayüzünü bileşen (component) bazlı, yeniden kullanılabilir ve hızlı bir şekilde oluşturmak için tercih edildi. React'in Virtual DOM yapısı, uygulamanın performanslı çalışmasını sağlar.
* **Vite:** Geleneksel `create-react-app` yerine çok daha hızlı bir derleme ve geliştirme sunucusu sunduğu için proje başlatıcı (bundler) olarak kullanıldı.
* **TypeScript (TSX):** JavaScript'e statik tip denetimi (type-checking) ekleyerek, geliştirme aşamasında hataları önceden yakalamak ve daha güvenli bir kod tabanı oluşturmak için kullanıldı.
* **React Router DOM:** Tek sayfa uygulaması (Single Page Application - SPA) mantığını kurmak için kullanıldı. Sayfa yenilenmeden component'ler arası (Dashboard, Study Module, Career Advisor) geçiş yapılmasını sağlar.
* **Lucide React:** Modern, hafif ve ölçeklenebilir SVG ikonları kullanmak için projeye dahil edildi.

### 2. Mimari ve Bileşen (Component) Yapısı
Uygulama `App.tsx` ana bileşeni etrafında şekillendirilmiştir:
* **`App.tsx` (Layout):** Uygulamanın iskeletini oluşturur. Üst navigasyon çubuğu (Top Navbar) ve ana içerik alanını (Main Content) barındırır. Tüm sayfalar bu iskeletin içinde `<Routes>` yapısı aracılığıyla render edilir.
* **`Dashboard.tsx`:** Kullanıcının genel durumunu gösteren özet sayfasıdır. İlerleme çubukları (progress bars), istatistik kartları ve yapay zeka tavsiyeleri (AI Insights) için modüller içerir.
* **`StudyModule.tsx`:** Öğrenme ve çalışma modülüdür. Kullanıcının döküman (PDF, PPTX) yükleyebileceği alanları ve otomatik özetleme (AI Summary) arayüzlerini içerir.
* **`CareerAdvisor.tsx`:** Kariyer odaklı modüldür. CV yükleme, yetenek analizi (Skill Gap Analysis) ve yapay zeka destekli mülakat simülatörü arayüzünü barındırır.

### 3. UI/UX (Kullanıcı Arayüzü ve Deneyimi) Tasarım Kararları
Viva sınavında jüri tasarımı sorarsa şu şekilde açıklayabilirsiniz:
* **Glassmorphism (Cam Efekti):** Uygulamanın modern ve derinlikli görünmesi için CSS'te `backdrop-filter: blur()` özelliği kullanılarak yarı saydam, cam benzeri kartlar oluşturuldu. Bu, arayüze fütüristik bir "Yapay Zeka" asistanı hissi verir.
* **Renk Paleti:** Siyah ve Koyu Lacivert (Navy Blue) arka plan üzerine Neon Turuncu vurgular (accent color) kullanıldı. Bu yüksek kontrast, önemli butonların ve verilerin kullanıcının dikkatini hemen çekmesini sağlar.
* **Top Navbar:** Başlangıçta sol tarafta olan menü, uygulamanın daha profesyonel ve geniş bir çalışma alanı (dashboard) sunması için üst kısma (Top Navbar) taşındı.
* **Glow (Parlama) Efekti:** Kullanıcı deneyimini dinamikleştirmek için, menü elemanlarının ve butonların üzerine fare ile gelindiğinde (hover state) turuncu renkli `box-shadow` ve `text-shadow` kullanılarak parlama animasyonları eklendi.

### 4. Karşılaşılan Zorluklar ve Çözümleri (Viva İçin Ekstra)
* *Durum:* Başlangıçta ortamda Node.js kurulu değildi.
* *Çözüm:* Ortam bağımlılıklarını yönetmek ve `npm run dev` ile yerel sunucuyu başlatabilmek için `winget` paket yöneticisi kullanılarak Node.js sisteme otomatik olarak entegre edildi. Ardından gerekli tüm modüller (`npm install`) yüklenerek proje ayağa kaldırıldı.

---

## Aşama 2: Backend Core (Python FastAPI) - [TAMAMLANDI]

Bu aşamada uygulamanın iş mantığını ve veri işleme süreçlerini yürüten sunucu altyapısı kuruldu.

### 1. Kullanılan Teknolojiler
* **FastAPI:** Yüksek performanslı ve asenkron (async) yapısı sayesinde, Makine Öğrenimi modellerini barındırmak için geleneksel Flask'e göre çok daha modern bir tercih olarak kullanıldı.
* **Uvicorn:** FastAPI uygulamasını çalıştıran ASGI web sunucusudur.

### 2. Mimari ve API Yönlendiricileri (Routers)
* `main.py` dosyası üzerinden CORS (Cross-Origin Resource Sharing) ayarları yapılarak React (Frontend) ile iletişimi sağlandı.
* **Modülerlik:** API uç noktaları `routers/` klasörü altında `study.py` ve `career.py` olarak ayrılarak mikroservis mantığına yakın bir temiz kod (Clean Code) yapısı kuruldu.

---

## Aşama 3: Makine Öğrenimi Motoru (ML Engine) - [TAMAMLANDI]

Projenin "yapay zeka" kalbi olan bu aşamada, gerçek Kaggle veri setleri eğitilip entegre edildi.

### 1. Kullanılan Algoritmalar ve Teknolojiler
* **Pandas:** Kaggle'dan indirilen `.csv` formatındaki veri setini okumak, düzenlemek ve veriyi temizlemek için (Data Preprocessing) kullanıldı.
* **Scikit-Learn:** Makine öğrenimi algoritmalarının bel kemiğidir. Metin madenciliği ve sınıflandırma için kullanıldı.
* **TF-IDF (Term Frequency-Inverse Document Frequency):** Kullanıcının CV'sindeki kelimelerin istatistiksel önemini hesaplamak ve "Yetenek (Skill) Anahtar Kelimelerini" çıkarmak için kullanıldı.
* **Random Forest Classifier (Rastgele Orman):** TF-IDF ile vektörel hale getirilen CV metinlerini, Kaggle veri setindeki iş rolleriyle (Örn: Data Scientist, HR) eşleştirmek için kullanılan güçlü bir topluluk (ensemble) makine öğrenimi algoritmasıdır.

### 2. Sistemin Çalışma Mantığı (Viva Sınavı İçin Çok Önemli)
Jüriye ML entegrasyonunu şu şekilde anlatabilirsiniz:
1. **Eğitim Aşaması (Training):** Sistem ilk olarak `resume.csv` verisini Pandas ile okur. `TfidfVectorizer` kullanarak metinleri kelime vektörlerine dönüştürür. Ardından *Random Forest* algoritması bu vektörler ile meslek kategorileri arasındaki ilişkiyi öğrenir.
2. **Kalıcılık (Persistence):** Eğitilen model her defasında baştan eğitilmesin diye `joblib` kütüphanesi kullanılarak `.pkl` formatında diske kaydedilir (`rf_model.pkl`).
3. **Çıkarım (Inference):** Kullanıcı UI üzerinden yeni bir CV yüklediğinde, Backend CV metnini alır, aynı temizleme aşamalarından geçirir ve kaydedilmiş `.pkl` modeline sorarak saniyeler içinde "Size en uygun rol: X" sonucunu (Prediction) hesaplayıp Frontend'e döndürür.
