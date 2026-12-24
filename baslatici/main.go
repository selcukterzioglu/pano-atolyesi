// Tesisat Panosu başlatıcısı: web dosyalarını programın içinden yayınlar, kendi penceresinde açar ve
// taslakları programın yanındaki gizli ".veri" klasöründe saklar.
package main

import (
	"crypto/rand"
	"embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

//go:embed all:web
var gomulu embed.FS

// Aynı kapı kullanılınca tarayıcı pencere boyutunu hatırlar; doluysa boş bir kapı seçilir.
const (
	tercihAdres = "127.0.0.1:47615"
	enBuyukVeri = 20 << 20
)

type calisan struct{ Adres, Anahtar string }

type sunucu struct {
	veri, anahtar, adres string
	web                  http.Handler
	kapat                func()

	kilit      sync.Mutex // veri dosyası
	zaman      sync.Mutex // aşağıdaki iki alan
	sonYoklama time.Time
	vedaAni    time.Time
}

func yeniSunucu(veri, anahtar, adres string, web fs.FS) *sunucu {
	return &sunucu{veri: veri, anahtar: anahtar, adres: adres, web: http.FileServer(http.FS(web)), sonYoklama: time.Now(), kapat: func() {}}
}

func (s *sunucu) yokla() {
	s.zaman.Lock()
	defer s.zaman.Unlock()
	s.sonYoklama, s.vedaAni = time.Now(), time.Time{}
}

// Kapanma zamanı: pencere veda edip 5 saniye içinde geri dönmediyse ya da uzun süre ses yoksa.
func (s *sunucu) bitti(bekleme time.Duration) bool {
	s.zaman.Lock()
	defer s.zaman.Unlock()
	if !s.vedaAni.IsZero() && time.Since(s.vedaAni) > 5*time.Second {
		return true
	}
	return time.Since(s.sonYoklama) > bekleme
}

func (s *sunucu) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Host != s.adres {
		http.Error(w, "geçersiz adres", http.StatusForbidden)
		return
	}
	if !strings.HasPrefix(r.URL.Path, "/api/") {
		w.Header().Set("Cache-Control", "no-store")
		s.web.ServeHTTP(w, r)
		return
	}
	// sendBeacon başlık ekleyemediği için anahtar adres satırından da kabul edilir
	if r.Header.Get("X-Anahtar") != s.anahtar && r.URL.Query().Get("k") != s.anahtar {
		http.Error(w, "yetkisiz", http.StatusForbidden)
		return
	}
	dosya := filepath.Join(s.veri, "pano.json")
	switch r.Method + " " + r.URL.Path {
	case "GET /api/yasiyor":
		s.yokla()
		w.WriteHeader(http.StatusNoContent)
	case "POST /api/veda":
		s.zaman.Lock()
		s.vedaAni = time.Now()
		s.zaman.Unlock()
		w.WriteHeader(http.StatusNoContent)
	case "GET /api/veri":
		s.kilit.Lock()
		defer s.kilit.Unlock()
		icerik, err := os.ReadFile(dosya)
		if errors.Is(err, fs.ErrNotExist) {
			icerik = []byte("{}")
		} else if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Write(icerik)
	case "POST /api/veri":
		icerik, err := io.ReadAll(http.MaxBytesReader(w, r.Body, enBuyukVeri))
		var alanlar map[string]string
		if err != nil || json.Unmarshal(icerik, &alanlar) != nil {
			http.Error(w, "geçersiz veri", http.StatusBadRequest)
			return
		}
		s.kilit.Lock()
		defer s.kilit.Unlock()
		if err := guvenliYaz(dosya, icerik); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	default:
		http.NotFound(w, r)
	}
}

// Önce yan dosyaya yazılıp adı değiştirilir: yarım kalan yazma eski dosyayı bozmaz.
func guvenliYaz(yol string, icerik []byte) error {
	gecici := yol + ".yeni"
	f, err := os.OpenFile(gecici, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, 0o600)
	if err != nil {
		return err
	}
	_, err = f.Write(icerik)
	if err == nil {
		err = f.Sync()
	}
	if kapanis := f.Close(); err == nil {
		err = kapanis
	}
	if err != nil {
		return err
	}
	return os.Rename(gecici, yol)
}

func yasiyorMu(c calisan) bool {
	istek, err := http.NewRequest(http.MethodGet, "http://"+c.Adres+"/api/yasiyor", nil)
	if err != nil || !strings.HasPrefix(c.Adres, "127.0.0.1:") {
		return false
	}
	istek.Header.Set("X-Anahtar", c.Anahtar)
	yanit, err := (&http.Client{Timeout: time.Second}).Do(istek)
	if err != nil {
		return false
	}
	yanit.Body.Close()
	return yanit.StatusCode == http.StatusNoContent
}

func veriKlasoru(ust string) (string, error) {
	veri := filepath.Join(ust, ".veri")
	if err := os.MkdirAll(veri, 0o700); err != nil {
		return "", fmt.Errorf("veri klasörü oluşturulamadı (bellek yazmaya kapalı olabilir): %w", err)
	}
	gizle(veri)
	return veri, nil
}

func calistir() error {
	klasor := flag.String("klasor", "", "verilerin yazılacağı klasörün üstü (varsayılan: programın klasörü)")
	tarayicisiz := flag.Bool("tarayicisiz", false, "tarayıcıyı açma")
	flag.Parse()
	if *klasor == "" {
		program, err := os.Executable()
		if err != nil {
			return err
		}
		*klasor = filepath.Dir(program)
	}
	veri, err := veriKlasoru(*klasor)
	if err != nil {
		return err
	}

	// Aynı klasör için ikinci kez çalıştırılırsa açık olana gidilir
	isaret := filepath.Join(veri, ".calisiyor")
	if icerik, err := os.ReadFile(isaret); err == nil {
		var c calisan
		if json.Unmarshal(icerik, &c) == nil && yasiyorMu(c) {
			if !*tarayicisiz {
				uygulamayiAc("http://" + c.Adres + "/?k=" + c.Anahtar)
			}
			return nil
		}
	}

	dinleyici, err := net.Listen("tcp", tercihAdres)
	if err != nil {
		dinleyici, err = net.Listen("tcp", "127.0.0.1:0")
	}
	if err != nil {
		return err
	}
	rastgele := make([]byte, 24)
	if _, err := rand.Read(rastgele); err != nil {
		return err
	}
	web, err := fs.Sub(gomulu, "web")
	if err != nil {
		return err
	}
	s := yeniSunucu(veri, hex.EncodeToString(rastgele), dinleyici.Addr().String(), web)
	http1 := &http.Server{Handler: s, ReadHeaderTimeout: 10 * time.Second}
	icerik, _ := json.Marshal(calisan{s.adres, s.anahtar})
	if err := guvenliYaz(isaret, icerik); err != nil {
		return fmt.Errorf("veri klasörüne yazılamıyor: %w", err)
	}
	go func() {
		for range time.Tick(time.Second) {
			if s.bitti(15 * time.Minute) {
				s.kilit.Lock() // süren yazma bitsin
				os.Remove(isaret)
				http1.Close()
				return
			}
		}
	}()

	adres := "http://" + s.adres + "/?k=" + s.anahtar
	fmt.Println("TESİSAT PANOSU çalışıyor. Veriler:", veri)
	fmt.Println("Pencere açılmazsa şu adresi açın:", adres)
	if !*tarayicisiz {
		uygulamayiAc(adres)
	}
	if err := http1.Serve(dinleyici); !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}

func main() {
	if err := calistir(); err != nil {
		bildir("Tesisat Panosu açılamadı: " + err.Error())
		os.Exit(1)
	}
}
