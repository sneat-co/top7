// Copyright (c) 2026 Sneat.app
package facade4top7

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/dal-go/dalgo/adapters/dalgo2memory"
	"github.com/dal-go/dalgo/dal"
	"github.com/sneat-co/top7/backend/models4top7"
	"strings"
	"sync"
	"testing"
	"time"
)

type allowAll struct{}

func (allowAll) AuthorizeSpace(context.Context, dal.ReadTransaction, string, string) error {
	return nil
}
func (allowAll) AuthorizeContact(context.Context, dal.ReadTransaction, string, string) error {
	return nil
}
func fixture(t *testing.T) (Facade, dal.DB, AuthenticatedUser) {
	t.Helper()
	db := dalgo2memory.NewDB()
	r := models4top7.MemberRecord("user1")
	m := r.Data().(*models4top7.MemberDbo)
	m.MembershipActive = true
	m.PaidUntil = time.Now().Add(time.Hour)
	if err := db.RunReadwriteTransaction(context.Background(), func(ctx context.Context, tx dal.ReadwriteTransaction) error { return tx.Insert(ctx, r) }); err != nil {
		t.Fatal(err)
	}
	return NewFacade(db, allowAll{}), db, AuthenticatedUser{UID: "user1", PhoneVerified: true}
}
func nomination(seat int, contact string, expected *string) NominateRequest {
	return NominateRequest{SpaceID: "space1", Seat: seat, ContactID: contact, DisplayName: "Jane", Reason: "Exceptional professional", ExpectedNominationID: expected}
}
func TestNominationLifecycle(t *testing.T) {
	f, db, u := fixture(t)
	first, err := f.Nominate(context.Background(), u, nomination(1, "contact1", nil))
	if err != nil {
		t.Fatal(err)
	}
	if _, err = f.Nominate(context.Background(), u, nomination(2, "contact1", nil)); !errors.Is(err, ErrDuplicateContact) {
		t.Fatalf("duplicate: %v", err)
	}
	wrong := "stale"
	if _, err = f.Nominate(context.Background(), u, nomination(1, "contact2", &wrong)); !errors.Is(err, ErrConflict) {
		t.Fatalf("stale: %v", err)
	}
	next, err := f.Nominate(context.Background(), u, nomination(1, "contact2", &first.ID))
	if err != nil {
		t.Fatal(err)
	}
	old := models4top7.NominationRecord("space1", first.ID)
	if err = db.Get(context.Background(), old); err != nil {
		t.Fatal(err)
	}
	if old.Data().(*models4top7.NominationDbo).EndedAt == nil {
		t.Fatal("replaced nomination was not archived")
	}
	mr := models4top7.MemberRecord("user1")
	if err = db.Get(context.Background(), mr); err != nil {
		t.Fatal(err)
	}
	mr.Data().(*models4top7.MemberDbo).MembershipActive = false
	if err = db.RunReadwriteTransaction(context.Background(), func(ctx context.Context, tx dal.ReadwriteTransaction) error { return tx.Set(ctx, mr) }); err != nil {
		t.Fatal(err)
	}
	if err = f.Remove(context.Background(), u, RemoveRequest{SpaceID: "space1", Seat: 1, ExpectedNominationID: next.ID}); err != nil {
		t.Fatalf("expired member withdrawal: %v", err)
	}
}
func TestValidationAndEligibility(t *testing.T) {
	f, _, u := fixture(t)
	bad := nomination(8, "contact1", nil)
	if _, err := f.Nominate(context.Background(), u, bad); !errors.Is(err, ErrInvalidSeat) {
		t.Fatalf("seat: %v", err)
	}
	bad = nomination(1, "bad/contact", nil)
	if _, err := f.Nominate(context.Background(), u, bad); !errors.Is(err, ErrInvalidRequest) {
		t.Fatalf("id: %v", err)
	}
	bad = nomination(1, "contact1", nil)
	bad.Reason = ""
	if _, err := f.Nominate(context.Background(), u, bad); !errors.Is(err, ErrInvalidRequest) {
		t.Fatalf("reason: %v", err)
	}
	u.PhoneVerified = false
	if _, err := f.Nominate(context.Background(), u, nomination(1, "contact1", nil)); !errors.Is(err, ErrPhoneRequired) {
		t.Fatalf("phone: %v", err)
	}
}
func TestSevenSeatsAreGlobalAcrossSpaces(t *testing.T) {
	f, _, u := fixture(t)
	for i := 1; i <= 7; i++ {
		if _, err := f.Nominate(context.Background(), u, nomination(i, "contact"+string(rune('0'+i)), nil)); err != nil {
			t.Fatal(err)
		}
	}
	in := nomination(1, "other", nil)
	in.SpaceID = "space2"
	if _, err := f.Nominate(context.Background(), u, in); !errors.Is(err, ErrBoundToOtherSpace) {
		t.Fatalf("cross-space: %v", err)
	}
}

func TestConcurrentSeatClaimHasSingleWinner(t *testing.T) {
	f, _, u := fixture(t)
	start := make(chan struct{})
	errs := make(chan error, 2)
	var wg sync.WaitGroup
	for _, contact := range []string{"contact1", "contact2"} {
		wg.Add(1)
		go func(c string) {
			defer wg.Done()
			<-start
			_, err := f.Nominate(context.Background(), u, nomination(1, c, nil))
			errs <- err
		}(contact)
	}
	close(start)
	wg.Wait()
	close(errs)
	success, conflict := 0, 0
	for err := range errs {
		if err == nil {
			success++
		} else if errors.Is(err, ErrConflict) {
			conflict++
		} else {
			t.Fatalf("unexpected: %v", err)
		}
	}
	if success != 1 || conflict != 1 {
		t.Fatalf("success=%d conflict=%d", success, conflict)
	}
}

func TestPublicProjectionRequiresCurrentSourceAndDoesNotLeakContact(t *testing.T) {
	f, db, u := fixture(t)
	n, err := f.Nominate(context.Background(), u, nomination(1, "privateContact", nil))
	if err != nil {
		t.Fatal(err)
	}
	pr := models4top7.PublicNominationRecord("public1")
	p := pr.Data().(*models4top7.PublicNominationDbo)
	p.ID = "public1"
	p.SourceMemberUID = u.UID
	p.SourceSpaceID = "space1"
	p.SourceNominationID = n.ID
	p.Approved = true
	p.Recipient = models4top7.PublicIdentity{ID: "person1", DisplayName: "Jane"}
	p.Nominator = models4top7.PublicIdentity{ID: "member1", DisplayName: "Alex"}
	p.Reason = n.Reason
	p.StartedAt = n.CreatedAt
	if err = db.RunReadwriteTransaction(context.Background(), func(ctx context.Context, tx dal.ReadwriteTransaction) error { return tx.Insert(ctx, pr) }); err != nil {
		t.Fatal(err)
	}
	got, err := f.PublicNomination(context.Background(), "public1")
	if err != nil {
		t.Fatal(err)
	}
	b, _ := json.Marshal(got)
	if strings.Contains(string(b), "privateContact") || strings.Contains(string(b), "SourceMemberUID") {
		t.Fatalf("private data leaked: %s", b)
	}
	if err = f.Remove(context.Background(), u, RemoveRequest{SpaceID: "space1", Seat: 1, ExpectedNominationID: n.ID}); err != nil {
		t.Fatal(err)
	}
	if _, err = f.PublicNomination(context.Background(), "public1"); !errors.Is(err, ErrNotFound) {
		t.Fatalf("ended source remained public: %v", err)
	}
}
