// Copyright (c) 2026 Sneat.app
package api4top7

import (
	"encoding/json"
	"errors"
	"github.com/sneat-co/top7/backend/facade4top7"
	"io"
	"net/http"
	"strings"
)

type handler struct {
	app  facade4top7.Facade
	auth facade4top7.Authenticator
}

func NewHTTPHandler(app facade4top7.Facade, auth facade4top7.Authenticator) http.Handler {
	h := handler{app: app, auth: auth}
	m := http.NewServeMux()
	m.HandleFunc("GET /v0/api4top7/board", h.board)
	m.HandleFunc("POST /v0/api4top7/nominate", h.nominate)
	m.HandleFunc("POST /v0/api4top7/remove", h.remove)
	m.HandleFunc("GET /v0/api4top7/public/people/{id}", h.person)
	m.HandleFunc("GET /v0/api4top7/public/members/{id}", h.member)
	m.HandleFunc("GET /v0/api4top7/public/nominations/{id}", h.nomination)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "private, no-store")
		m.ServeHTTP(w, r)
	})
}
func (h handler) user(r *http.Request) (facade4top7.AuthenticatedUser, error) {
	v := strings.TrimSpace(r.Header.Get("Authorization"))
	if !strings.HasPrefix(v, "Bearer ") {
		return facade4top7.AuthenticatedUser{}, facade4top7.ErrUnauthorized
	}
	u, err := h.auth.Authenticate(r.Context(), strings.TrimSpace(strings.TrimPrefix(v, "Bearer ")))
	if err != nil || u.UID == "" || u.Disabled {
		return facade4top7.AuthenticatedUser{}, facade4top7.ErrUnauthorized
	}
	return u, nil
}
func (h handler) board(w http.ResponseWriter, r *http.Request) {
	u, e := h.user(r)
	if e != nil {
		fail(w, e)
		return
	}
	v, e := h.app.Board(r.Context(), u, r.URL.Query().Get("spaceID"))
	respond(w, v, e)
}
func (h handler) nominate(w http.ResponseWriter, r *http.Request) {
	u, e := h.user(r)
	if e != nil {
		fail(w, e)
		return
	}
	var in facade4top7.NominateRequest
	if e = decode(r, &in); e != nil {
		fail(w, e)
		return
	}
	v, e := h.app.Nominate(r.Context(), u, in)
	if e == nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(v)
		return
	}
	fail(w, e)
}
func (h handler) remove(w http.ResponseWriter, r *http.Request) {
	u, e := h.user(r)
	if e != nil {
		fail(w, e)
		return
	}
	var in facade4top7.RemoveRequest
	if e = decode(r, &in); e == nil {
		e = h.app.Remove(r.Context(), u, in)
	}
	if e != nil {
		fail(w, e)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
func (h handler) person(w http.ResponseWriter, r *http.Request) {
	v, e := h.app.PublicPerson(r.Context(), r.PathValue("id"))
	respond(w, v, e)
}
func (h handler) member(w http.ResponseWriter, r *http.Request) {
	v, e := h.app.PublicMember(r.Context(), r.PathValue("id"))
	respond(w, v, e)
}
func (h handler) nomination(w http.ResponseWriter, r *http.Request) {
	v, e := h.app.PublicNomination(r.Context(), r.PathValue("id"))
	respond(w, v, e)
}
func decode(r *http.Request, v any) error {
	d := json.NewDecoder(io.LimitReader(r.Body, (64<<10)+1))
	d.DisallowUnknownFields()
	if err := d.Decode(v); err != nil {
		return facade4top7.ErrInvalidRequest
	}
	var extra any
	if err := d.Decode(&extra); err != io.EOF {
		return facade4top7.ErrInvalidRequest
	}
	return nil
}
func respond(w http.ResponseWriter, v any, e error) {
	if e != nil {
		fail(w, e)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(v)
}
func fail(w http.ResponseWriter, e error) {
	status := http.StatusInternalServerError
	switch {
	case errors.Is(e, facade4top7.ErrUnauthorized):
		status = 401
	case errors.Is(e, facade4top7.ErrForbidden), errors.Is(e, facade4top7.ErrPhoneRequired), errors.Is(e, facade4top7.ErrMembershipRequired):
		status = 403
	case errors.Is(e, facade4top7.ErrNotFound):
		status = 404
	case errors.Is(e, facade4top7.ErrConflict), errors.Is(e, facade4top7.ErrDuplicateContact), errors.Is(e, facade4top7.ErrBoundToOtherSpace):
		status = 409
	case errors.Is(e, facade4top7.ErrInvalidSeat), errors.Is(e, facade4top7.ErrInvalidRequest):
		status = 400
	}
	http.Error(w, http.StatusText(status), status)
}
