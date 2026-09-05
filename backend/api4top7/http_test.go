// Copyright (c) 2026 Sneat.app
package api4top7

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"github.com/dal-go/dalgo/adapters/dalgo2memory"
	"github.com/dal-go/dalgo/dal"
	"github.com/sneat-co/top7/backend/facade4top7"
	"github.com/sneat-co/top7/backend/models4top7"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

type auth struct{ err error }

func (a auth) Authenticate(context.Context, string) (facade4top7.AuthenticatedUser, error) {
	return facade4top7.AuthenticatedUser{UID: "user1", PhoneVerified: true}, a.err
}

type allow struct{}

func (allow) AuthorizeSpace(context.Context, dal.ReadTransaction, string, string) error { return nil }
func (allow) AuthorizeContact(context.Context, dal.ReadTransaction, string, string, string) error {
	return nil
}
func testHandler(t *testing.T, a auth) http.Handler {
	t.Helper()
	db := dalgo2memory.NewDB()
	r := models4top7.MemberRecord("user1")
	m := r.Data().(*models4top7.MemberDbo)
	m.MembershipActive = true
	m.PaidUntil = time.Now().Add(time.Hour)
	if err := db.RunReadwriteTransaction(context.Background(), func(ctx context.Context, tx dal.ReadwriteTransaction) error { return tx.Insert(ctx, r) }); err != nil {
		t.Fatal(err)
	}
	return NewHTTPHandler(facade4top7.NewFacade(db, allow{}), a)
}
func TestNominateHTTPBoundary(t *testing.T) {
	h := testHandler(t, auth{})
	body := `{"spaceID":"space1","seat":1,"expectedNominationID":null,"contactID":"private-contact","displayName":"Jane","reason":"Excellent colleague","relationship":"coworker","tags":["Go"]}`
	r := httptest.NewRequest(http.MethodPost, "/v0/api4top7/nominate", strings.NewReader(body))
	r.Header.Set("Authorization", "Bearer token")
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if w.Code != 201 {
		t.Fatalf("status=%d body=%s", w.Code, w.Body.String())
	}
	if got := w.Header().Get("Content-Type"); got != "application/json" {
		t.Fatalf("content-type=%q", got)
	}
	if !strings.Contains(w.Header().Get("Cache-Control"), "no-store") {
		t.Fatal("missing no-store")
	}
	var decoded map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &decoded); err != nil {
		t.Fatal(err)
	}
	for _, key := range []string{"spaceID", "memberUID"} {
		if _, ok := decoded[key]; ok {
			t.Fatalf("private %s leaked: %s", key, w.Body.String())
		}
	}
}
func TestAuthenticationErrorsAreUnauthorized(t *testing.T) {
	h := testHandler(t, auth{err: errors.New("firebase rejected token")})
	r := httptest.NewRequest(http.MethodGet, "/v0/api4top7/board?spaceID=space1", nil)
	r.Header.Set("Authorization", "Bearer invalid")
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if w.Code != 401 {
		t.Fatalf("status=%d", w.Code)
	}
}
func TestJSONParserRejectsTrailingAndOversizedInput(t *testing.T) {
	h := testHandler(t, auth{})
	for name, body := range map[string][]byte{"trailing": []byte(`{} {}`), "oversized": bytes.Repeat([]byte("x"), 70<<10)} {
		t.Run(name, func(t *testing.T) {
			r := httptest.NewRequest(http.MethodPost, "/v0/api4top7/nominate", bytes.NewReader(body))
			r.Header.Set("Authorization", "Bearer token")
			w := httptest.NewRecorder()
			h.ServeHTTP(w, r)
			if w.Code != 400 {
				t.Fatalf("status=%d", w.Code)
			}
		})
	}
}
func TestPublicRoutesAreNoStoreAndDoNotExposeMissingData(t *testing.T) {
	h := testHandler(t, auth{})
	for _, path := range []string{"/v0/api4top7/public/people/missing", "/v0/api4top7/public/members/missing", "/v0/api4top7/public/nominations/missing"} {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest(http.MethodGet, path, nil))
		if w.Code != 404 {
			t.Fatalf("%s status=%d", path, w.Code)
		}
		if !strings.Contains(w.Header().Get("Cache-Control"), "no-store") {
			t.Fatalf("%s missing no-store", path)
		}
	}
}
