// Copyright (c) 2026 Sneat.app
package facade4top7

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"strings"
	"time"

	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/record"
	"github.com/sneat-co/top7/backend/models4top7"
)

type Facade struct {
	db            dal.DB
	authorization Authorization
	now           func() time.Time
}

func NewFacade(db dal.DB, a Authorization) Facade {
	return Facade{db: db, authorization: a, now: time.Now}
}
func (f Facade) Board(ctx context.Context, u AuthenticatedUser, spaceID string) (out Board, err error) {
	if u.UID == "" || u.Disabled {
		return out, ErrUnauthorized
	}
	if !validID(spaceID) {
		return out, ErrInvalidRequest
	}
	err = f.db.RunReadonlyTransaction(ctx, func(ctx context.Context, tx dal.ReadTransaction) error {
		if err := f.authorization.AuthorizeSpace(ctx, tx, u.UID, spaceID); err != nil {
			return ErrForbidden
		}
		mr := models4top7.MemberRecord(u.UID)
		if err := getOptional(ctx, tx, mr); err != nil {
			return err
		}
		m := mr.Data().(*models4top7.MemberDbo)
		out.BoundSpaceID = m.BoundSpaceID
		out.Eligibility = eligibility(u, m, f.now())
		for i := range out.Slots {
			out.Slots[i].Seat = i + 1
			if m.Seats[i].NominationID != "" {
				nr := models4top7.NominationRecord(m.BoundSpaceID, m.Seats[i].NominationID)
				if err := tx.Get(ctx, nr); err != nil {
					return err
				}
				out.Slots[i].Nomination = nr.Data().(*models4top7.NominationDbo)
			}
		}
		return nil
	})
	return
}
func eligibility(u AuthenticatedUser, m *models4top7.MemberDbo, now time.Time) Eligibility {
	e := Eligibility{PhoneVerified: u.PhoneVerified, MembershipActive: m.MembershipActive}
	if !m.PaidUntil.IsZero() {
		p := m.PaidUntil
		e.PaidUntil = &p
	}
	if !u.PhoneVerified {
		e.Reason = "phone_verification_required"
	} else if !m.MembershipActive || !m.PaidUntil.After(now) {
		e.Reason = "paid_membership_required"
	} else {
		e.CanNominate = true
	}
	return e
}
func (f Facade) Nominate(ctx context.Context, u AuthenticatedUser, in NominateRequest) (made models4top7.NominationDbo, err error) {
	if u.UID == "" || u.Disabled {
		return made, ErrUnauthorized
	}
	if !u.PhoneVerified {
		return made, ErrPhoneRequired
	}
	if in.Seat < 1 || in.Seat > 7 {
		return made, ErrInvalidSeat
	}
	if !validID(in.SpaceID) || !validID(in.ContactID) || strings.TrimSpace(in.DisplayName) == "" || strings.TrimSpace(in.Reason) == "" {
		return made, ErrInvalidRequest
	}
	id, err := newID()
	if err != nil {
		return made, err
	}
	now := f.now().UTC()
	err = f.db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		if err := f.authorization.AuthorizeSpace(ctx, tx, u.UID, in.SpaceID); err != nil {
			return ErrForbidden
		}
		if err := f.authorization.AuthorizeContact(ctx, tx, in.SpaceID, in.ContactID); err != nil {
			return ErrForbidden
		}
		mr := models4top7.MemberRecord(u.UID)
		if err := getOptional(ctx, tx, mr); err != nil {
			return err
		}
		m := mr.Data().(*models4top7.MemberDbo)
		if !m.MembershipActive || !m.PaidUntil.After(now) {
			return ErrMembershipRequired
		}
		if m.BoundSpaceID != "" && m.BoundSpaceID != in.SpaceID {
			return ErrBoundToOtherSpace
		}
		m.BoundSpaceID = in.SpaceID
		idx := in.Seat - 1
		expected := ""
		if in.ExpectedNominationID != nil {
			expected = *in.ExpectedNominationID
		}
		if m.Seats[idx].NominationID != expected {
			return ErrConflict
		}
		for i, s := range m.Seats {
			if i != idx && s.ContactID == in.ContactID {
				return ErrDuplicateContact
			}
		}
		if expected != "" {
			r := models4top7.NominationRecord(in.SpaceID, expected)
			if err := tx.Get(ctx, r); err != nil {
				return err
			}
			old := r.Data().(*models4top7.NominationDbo)
			old.SpaceID = in.SpaceID
			old.MemberUID = u.UID
			old.EndedAt = &now
			if err := tx.Set(ctx, r); err != nil {
				return err
			}
		}
		made = models4top7.NominationDbo{ID: id, SpaceID: in.SpaceID, MemberUID: u.UID, Seat: in.Seat, ContactID: in.ContactID, DisplayName: strings.TrimSpace(in.DisplayName), Reason: strings.TrimSpace(in.Reason), Relationship: strings.TrimSpace(in.Relationship), Tags: tags(in.Tags), CreatedAt: now}
		if err := made.Validate(); err != nil {
			return ErrInvalidRequest
		}
		nr := models4top7.NominationRecord(in.SpaceID, id)
		*nr.Data().(*models4top7.NominationDbo) = made
		m.Seats[idx] = models4top7.SeatRef{NominationID: id, ContactID: in.ContactID}
		if err := tx.Set(ctx, mr); err != nil {
			return err
		}
		return tx.Insert(ctx, nr)
	})
	return
}
func (f Facade) Remove(ctx context.Context, u AuthenticatedUser, in RemoveRequest) error {
	if u.UID == "" || u.Disabled {
		return ErrUnauthorized
	}
	if in.Seat < 1 || in.Seat > 7 {
		return ErrInvalidSeat
	}
	if !validID(in.SpaceID) || !validID(in.ExpectedNominationID) {
		return ErrInvalidRequest
	}
	return f.db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		mr := models4top7.MemberRecord(u.UID)
		if err := getOptional(ctx, tx, mr); err != nil {
			return err
		}
		m := mr.Data().(*models4top7.MemberDbo)
		if m.BoundSpaceID != in.SpaceID {
			return ErrBoundToOtherSpace
		}
		idx := in.Seat - 1
		if in.ExpectedNominationID == "" || m.Seats[idx].NominationID != in.ExpectedNominationID {
			return ErrConflict
		}
		nr := models4top7.NominationRecord(in.SpaceID, in.ExpectedNominationID)
		if err := tx.Get(ctx, nr); err != nil {
			return err
		}
		now := f.now().UTC()
		nr.Data().(*models4top7.NominationDbo).EndedAt = &now
		nr.Data().(*models4top7.NominationDbo).SpaceID = in.SpaceID
		nr.Data().(*models4top7.NominationDbo).MemberUID = u.UID
		m.Seats[idx] = models4top7.SeatRef{}
		if err := tx.Set(ctx, nr); err != nil {
			return err
		}
		return tx.Set(ctx, mr)
	})
}
func (f Facade) PublicPerson(ctx context.Context, id string) (out PublicPersonResponse, err error) {
	if !validID(id) {
		return out, ErrNotFound
	}
	r := models4top7.PublicPersonRecord(id)
	err = f.db.RunReadonlyTransaction(ctx, func(ctx context.Context, tx dal.ReadTransaction) error {
		if err := tx.Get(ctx, r); err != nil {
			return ErrNotFound
		}
		v := r.Data().(*models4top7.PublicPersonDbo)
		if !v.Approved {
			return ErrNotFound
		}
		out.Person = PublicPerson{ID: v.ID, DisplayName: v.DisplayName, Headline: v.Headline, Location: v.Location, Roles: v.Roles, ActiveNominationCount: v.ActiveNominationCount}
		for _, n := range v.Nominations {
			if f.activeSource(ctx, tx, n.SourceMemberUID, n.SourceSpaceID, n.SourceNominationID) {
				out.Nominations = append(out.Nominations, n)
			}
		}
		out.Person.ActiveNominationCount = len(out.Nominations)
		return nil
	})
	return
}
func (f Facade) PublicMember(ctx context.Context, id string) (out PublicMemberResponse, err error) {
	if !validID(id) {
		return out, ErrNotFound
	}
	r := models4top7.PublicMemberRecord(id)
	err = f.db.RunReadonlyTransaction(ctx, func(ctx context.Context, tx dal.ReadTransaction) error {
		if err := tx.Get(ctx, r); err != nil {
			return ErrNotFound
		}
		v := r.Data().(*models4top7.PublicMemberDbo)
		if !v.Approved {
			return ErrNotFound
		}
		mr := models4top7.MemberRecord(v.SourceMemberUID)
		if err := tx.Get(ctx, mr); err != nil {
			return ErrNotFound
		}
		m := mr.Data().(*models4top7.MemberDbo)
		if !m.MembershipActive || !m.PaidUntil.After(f.now()) {
			return ErrNotFound
		}
		out.Member = models4top7.PublicIdentity{ID: v.ID, DisplayName: v.DisplayName}
		for _, s := range v.Seats {
			if f.activeSource(ctx, tx, v.SourceMemberUID, m.BoundSpaceID, s.NominationID) {
				out.Seats = append(out.Seats, s)
			}
		}
		return nil
	})
	return
}
func (f Facade) PublicNomination(ctx context.Context, id string) (out PublicNominationResponse, err error) {
	if !validID(id) {
		return out, ErrNotFound
	}
	r := models4top7.PublicNominationRecord(id)
	err = f.db.RunReadonlyTransaction(ctx, func(ctx context.Context, tx dal.ReadTransaction) error {
		if err := tx.Get(ctx, r); err != nil {
			return ErrNotFound
		}
		v := r.Data().(*models4top7.PublicNominationDbo)
		if !v.Approved || !f.activeSource(ctx, tx, v.SourceMemberUID, v.SourceSpaceID, v.SourceNominationID) {
			return ErrNotFound
		}
		out.Nomination = PublicNomination{ID: v.ID, Recipient: v.Recipient, Nominator: v.Nominator, Reason: v.Reason, Relationship: v.Relationship, Roles: v.Roles, StartedAt: v.StartedAt}
		return nil
	})
	return
}
func (f Facade) activeSource(ctx context.Context, tx dal.ReadTransaction, uid, spaceID, nominationID string) bool {
	if !validID(uid) || !validID(spaceID) || !validID(nominationID) {
		return false
	}
	mr := models4top7.MemberRecord(uid)
	if tx.Get(ctx, mr) != nil {
		return false
	}
	m := mr.Data().(*models4top7.MemberDbo)
	if !m.MembershipActive || !m.PaidUntil.After(f.now()) || m.BoundSpaceID != spaceID {
		return false
	}
	found := false
	for _, s := range m.Seats {
		if s.NominationID == nominationID {
			found = true
			break
		}
	}
	if !found {
		return false
	}
	nr := models4top7.NominationRecord(spaceID, nominationID)
	if tx.Get(ctx, nr) != nil {
		return false
	}
	n := nr.Data().(*models4top7.NominationDbo)
	return n.EndedAt == nil
}
func (f Facade) public(ctx context.Context, r record.Record, ok func() bool) error {
	return f.db.RunReadonlyTransaction(ctx, func(ctx context.Context, tx dal.ReadTransaction) error {
		if err := tx.Get(ctx, r); err != nil {
			return ErrNotFound
		}
		if !ok() {
			return ErrNotFound
		}
		return nil
	})
}
func getOptional(ctx context.Context, tx dal.ReadSession, r record.Record) error {
	err := tx.Get(ctx, r)
	if record.IsNotFound(err) {
		r.SetError(nil)
		return nil
	}
	return err
}
func newID() (string, error) {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "", err
	}
	return hex.EncodeToString(b[:]), nil
}
func tags(v []string) []string {
	out := make([]string, 0, len(v))
	seen := map[string]bool{}
	for _, s := range v {
		s = strings.TrimSpace(s)
		if s != "" && !seen[s] {
			seen[s] = true
			out = append(out, s)
		}
	}
	return out
}

func validID(v string) bool { return v != "" && len(v) <= 200 && !strings.ContainsAny(v, "/\\") }
