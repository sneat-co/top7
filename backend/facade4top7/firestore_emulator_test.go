// Copyright (c) 2026 Sneat.app
package facade4top7

import (
	"cloud.google.com/go/firestore"
	"context"
	"fmt"
	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/dalgo2firestore"
	"github.com/sneat-co/top7/backend/models4top7"
	"google.golang.org/api/option"
	"os"
	"testing"
	"time"
)

func TestFirestoreEmulatorReplacementTransaction(t *testing.T) {
	if os.Getenv("FIRESTORE_EMULATOR_HOST") == "" {
		t.Skip("FIRESTORE_EMULATOR_HOST is not set")
	}
	ctx := context.Background()
	client, err := firestore.NewClient(ctx, "demo-top7-backend", option.WithoutAuthentication())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = client.Close() })
	db := dalgo2firestore.NewDatabase("top7-emulator", client)
	suffix := fmt.Sprintf("%d", time.Now().UnixNano())
	uid := "user_" + suffix
	space := "space_" + suffix
	r := models4top7.MemberRecord(uid)
	m := r.Data().(*models4top7.MemberDbo)
	m.MembershipActive = true
	m.PaidUntil = time.Now().Add(time.Hour)
	if err = db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error { return tx.Insert(ctx, r) }); err != nil {
		t.Fatal(err)
	}
	f := NewFacade(db, allowAll{})
	u := AuthenticatedUser{UID: uid, PhoneVerified: true}
	in := nomination(1, "contact_"+suffix, nil)
	in.SpaceID = space
	first, err := f.Nominate(ctx, u, in)
	if err != nil {
		t.Fatal(err)
	}
	in.ContactID = "replacement_" + suffix
	in.ExpectedNominationID = &first.ID
	second, err := f.Nominate(ctx, u, in)
	if err != nil {
		t.Fatalf("Firestore replacement transaction: %v", err)
	}
	old := models4top7.NominationRecord(space, first.ID)
	if err = db.Get(ctx, old); err != nil {
		t.Fatal(err)
	}
	if old.Data().(*models4top7.NominationDbo).EndedAt == nil {
		t.Fatal("old nomination not archived")
	}
	board, err := f.Board(ctx, u, space)
	if err != nil {
		t.Fatal(err)
	}
	if board.Slots[0].Nomination == nil || board.Slots[0].Nomination.ID != second.ID {
		t.Fatal("replacement not visible in board")
	}
}
