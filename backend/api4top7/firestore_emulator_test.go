// Copyright (c) 2026 Sneat.app
package api4top7

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"cloud.google.com/go/firestore"
	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/dalgo2firestore"
	"github.com/sneat-co/top7/backend/facade4top7"
	"github.com/sneat-co/top7/backend/models4top7"
	"google.golang.org/api/option"
)

func TestFirestoreEmulatorPublicHTTPAllowlist(t *testing.T) {
	if os.Getenv("FIRESTORE_EMULATOR_HOST") == "" {
		t.Skip("FIRESTORE_EMULATOR_HOST is not set")
	}
	ctx := context.Background()
	client, err := firestore.NewClient(ctx, "demo-top7-backend", option.WithoutAuthentication())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = client.Close() })
	db := dalgo2firestore.NewDatabase("top7-public-http", client)
	suffix := fmt.Sprintf("%d", time.Now().UnixNano())
	uid := "private_uid_" + suffix
	space := "private_space_" + suffix
	contact := "private_contact_" + suffix
	member := models4top7.MemberRecord(uid)
	md := member.Data().(*models4top7.MemberDbo)
	md.MembershipActive = true
	md.PaidUntil = time.Now().Add(time.Hour)
	if err = db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error { return tx.Insert(ctx, member) }); err != nil {
		t.Fatal(err)
	}
	app := facade4top7.NewFacade(db, allow{})
	u := facade4top7.AuthenticatedUser{UID: uid, PhoneVerified: true}
	nom, err := app.Nominate(ctx, u, facade4top7.NominateRequest{SpaceID: space, Seat: 1, ContactID: contact, DisplayName: "Jane Public", Reason: "Public reason"})
	if err != nil {
		t.Fatal(err)
	}
	personID := "person_" + suffix
	memberID := "member_" + suffix
	publicNomID := "public_nom_" + suffix
	recipient := models4top7.PublicIdentity{ID: personID, DisplayName: "Jane Public"}
	nominator := models4top7.PublicIdentity{ID: memberID, DisplayName: "Alex Public"}
	person := models4top7.PublicPersonRecord(personID)
	pd := person.Data().(*models4top7.PublicPersonDbo)
	pd.ID = personID
	pd.DisplayName = recipient.DisplayName
	pd.Approved = true
	pn := models4top7.PublicPersonNomination{ID: publicNomID, SourceMemberUID: uid, SourceSpaceID: space, SourceNominationID: nom.ID, Nominator: nominator, Reason: "Public reason", StartedAt: nom.CreatedAt}
	pd.Nominations = []models4top7.PublicPersonNomination{pn, pn}
	memberProjection := models4top7.PublicMemberRecord(memberID)
	pmd := memberProjection.Data().(*models4top7.PublicMemberDbo)
	pmd.ID = memberID
	pmd.SourceMemberUID = uid
	pmd.DisplayName = nominator.DisplayName
	pmd.Approved = true
	pmd.Seats = []models4top7.PublicSeat{{Seat: 1, NominationID: publicNomID, SourceNominationID: nom.ID, Recipient: recipient, Reason: "Public reason", StartedAt: nom.CreatedAt}}
	nominationProjection := models4top7.PublicNominationRecord(publicNomID)
	pnd := nominationProjection.Data().(*models4top7.PublicNominationDbo)
	pnd.ID = publicNomID
	pnd.SourceMemberUID = uid
	pnd.SourceSpaceID = space
	pnd.SourceNominationID = nom.ID
	pnd.Recipient = recipient
	pnd.Nominator = nominator
	pnd.Reason = "Public reason"
	pnd.StartedAt = nom.CreatedAt
	pnd.Approved = true
	if err = db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		if err := tx.Insert(ctx, person); err != nil {
			return err
		}
		if err := tx.Insert(ctx, memberProjection); err != nil {
			return err
		}
		return tx.Insert(ctx, nominationProjection)
	}); err != nil {
		t.Fatal(err)
	}
	h := NewHTTPHandler(app, auth{})
	for _, path := range []string{"/v0/api4top7/public/people/" + personID, "/v0/api4top7/public/members/" + memberID, "/v0/api4top7/public/nominations/" + publicNomID} {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest(http.MethodGet, path, nil))
		if w.Code != 200 {
			t.Fatalf("%s status=%d body=%s", path, w.Code, w.Body.String())
		}
		body := w.Body.String()
		for _, secret := range []string{uid, space, contact, nom.ID, "sourceMemberUID", "sourceSpaceID", "sourceNominationID"} {
			if strings.Contains(body, secret) {
				t.Fatalf("%s leaked %q: %s", path, secret, body)
			}
		}
		if strings.Contains(path, "/people/") && strings.Count(body, publicNomID) != 1 {
			t.Fatalf("person did not deduplicate source member: %s", body)
		}
	}
}
