package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
	"time"
)

func TestSunucu(t *testing.T) {
	s := yeniSunucu(t.TempDir(), "gizli", "127.0.0.1:1", fstest.MapFS{"index.html": {Data: []byte("merhaba")}})
	iste := func(yontem, yol, govde, anahtar, host string) *httptest.ResponseRecorder {
		r := httptest.NewRequest(yontem, yol, strings.NewReader(govde))
		r.Host = host
		r.Header.Set("X-Anahtar", anahtar)
		w := httptest.NewRecorder()
		s.ServeHTTP(w, r)
		return w
	}
	bekle := func(ad string, w *httptest.ResponseRecorder, kod int, govde string) {
		if w.Code != kod || (govde != "" && w.Body.String() != govde) {
			t.Errorf("%s: %d %q", ad, w.Code, w.Body.String())
		}
	}
	const h = "127.0.0.1:1"
	bekle("sayfa", iste("GET", "/", "", "", h), http.StatusOK, "merhaba")
	bekle("yabancı ad", iste("GET", "/", "", "", "kotu.example"), http.StatusForbidden, "")
	bekle("anahtarsız", iste("GET", "/api/veri", "", "", h), http.StatusForbidden, "")
	bekle("boş veri", iste("GET", "/api/veri", "", "gizli", h), http.StatusOK, "{}")
	bekle("yazma", iste("POST", "/api/veri", `{"a":"1"}`, "gizli", h), http.StatusNoContent, "")
	bekle("bozuk", iste("POST", "/api/veri", `{"a":`, "gizli", h), http.StatusBadRequest, "")
	bekle("okuma", iste("GET", "/api/veri", "", "gizli", h), http.StatusOK, `{"a":"1"}`)

	if s.bitti(time.Minute) {
		t.Error("veda olmadan kapanmamalı")
	}
	iste("POST", "/api/veda?k=gizli", "", "", h)
	s.vedaAni = s.vedaAni.Add(-6 * time.Second)
	if !s.bitti(time.Minute) {
		t.Error("vedadan sonra kapanmalı")
	}
	s.yokla() // yenileme: pencere geri döndü
	if s.bitti(time.Minute) {
		t.Error("geri dönen pencere kapanmayı iptal etmeli")
	}
}
