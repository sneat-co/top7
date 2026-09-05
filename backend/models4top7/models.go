// Copyright (c) 2026 Sneat.app
package models4top7

import (
	"errors"
	"github.com/dal-go/record"
	"strings"
	"time"
)

const (
	MembersCollection           = "members"
	SpacesCollection            = "spaces"
	ExtensionCollection         = "ext"
	NominationsCollection       = "nominations"
	PublicPeopleCollection      = "publicPeople"
	PublicMembersCollection     = "publicMembers"
	PublicNominationsCollection = "publicNominations"
)

type SeatRef struct {
	NominationID string `firestore:"nominationID,omitempty"`
	ContactID    string `firestore:"contactID,omitempty"`
}
type MemberDbo struct {
	BoundSpaceID     string     `firestore:"boundSpaceID,omitempty"`
	PaidUntil        time.Time  `firestore:"paidUntil,omitempty"`
	MembershipActive bool       `firestore:"membershipActive,omitempty"`
	Seats            [7]SeatRef `firestore:"seats,omitempty"`
}
type NominationDbo struct {
	ID           string     `firestore:"id" json:"id"`
	SpaceID      string     `firestore:"spaceID" json:"spaceID"`
	MemberUID    string     `firestore:"memberUID" json:"memberUID"`
	Seat         int        `firestore:"seat" json:"seat"`
	ContactID    string     `firestore:"contactID" json:"contactID"`
	DisplayName  string     `firestore:"displayName" json:"displayName"`
	Reason       string     `firestore:"reason,omitempty" json:"reason,omitempty"`
	Relationship string     `firestore:"relationship,omitempty" json:"relationship,omitempty"`
	Tags         []string   `firestore:"tags,omitempty" json:"tags,omitempty"`
	CreatedAt    time.Time  `firestore:"createdAt" json:"createdAt"`
	EndedAt      *time.Time `firestore:"endedAt,omitempty" json:"endedAt,omitempty"`
}

func (v NominationDbo) Validate() error {
	if v.Seat < 1 || v.Seat > 7 || !validID(v.ID) || !validID(v.SpaceID) || !validID(v.MemberUID) || !validID(v.ContactID) {
		return errors.New("invalid nomination identity or seat")
	}
	if n := len(strings.TrimSpace(v.DisplayName)); n < 1 || n > 200 {
		return errors.New("displayName must be 1..200 characters")
	}
	if n := len(strings.TrimSpace(v.Reason)); n < 1 || n > 2000 {
		return errors.New("reason must be 1..2000 characters")
	}
	if len(v.Relationship) > 100 || len(v.Tags) > 10 {
		return errors.New("relationship or tags exceed limit")
	}
	for _, tag := range v.Tags {
		if len(tag) > 50 {
			return errors.New("tag exceeds 50 characters")
		}
	}
	return nil
}

func validID(v string) bool { return v != "" && len(v) <= 200 && !strings.ContainsAny(v, "/\\") }

type PublicPersonDbo struct {
	ID                    string                   `firestore:"id"`
	DisplayName           string                   `firestore:"displayName"`
	Headline              string                   `firestore:"headline,omitempty"`
	Location              string                   `firestore:"location,omitempty"`
	Roles                 []string                 `firestore:"roles,omitempty"`
	ActiveNominationCount int                      `firestore:"activeNominationCount"`
	Nominations           []PublicPersonNomination `firestore:"nominations,omitempty"`
	Approved              bool                     `firestore:"approved"`
}
type PublicPersonNomination struct {
	ID                 string         `firestore:"id" json:"id"`
	SourceMemberUID    string         `firestore:"sourceMemberUID" json:"sourceMemberUID"`
	SourceSpaceID      string         `firestore:"sourceSpaceID" json:"sourceSpaceID"`
	SourceNominationID string         `firestore:"sourceNominationID" json:"sourceNominationID"`
	Nominator          PublicIdentity `firestore:"nominator" json:"nominator"`
	Reason             string         `firestore:"reason" json:"reason"`
	Relationship       string         `firestore:"relationship,omitempty" json:"relationship,omitempty"`
	Roles              []string       `firestore:"roles,omitempty" json:"roles,omitempty"`
	StartedAt          time.Time      `firestore:"startedAt" json:"startedAt"`
	EligibilityUntil   time.Time      `firestore:"eligibilityUntil" json:"-"`
}
type PublicIdentity struct {
	ID          string `firestore:"id" json:"id"`
	DisplayName string `firestore:"displayName" json:"displayName"`
}
type PublicMemberDbo struct {
	ID              string       `firestore:"id"`
	SourceMemberUID string       `firestore:"sourceMemberUID"`
	DisplayName     string       `firestore:"displayName"`
	Seats           []PublicSeat `firestore:"seats,omitempty"`
	Approved        bool         `firestore:"approved"`
}
type PublicSeat struct {
	Seat               int            `firestore:"seat" json:"seat"`
	NominationID       string         `firestore:"nominationID" json:"nominationId"`
	SourceNominationID string         `firestore:"sourceNominationID" json:"sourceNominationID"`
	Recipient          PublicIdentity `firestore:"recipient" json:"recipient"`
	Reason             string         `firestore:"reason" json:"reason"`
	StartedAt          time.Time      `firestore:"startedAt" json:"startedAt"`
	EligibilityUntil   time.Time      `firestore:"eligibilityUntil" json:"-"`
}
type PublicNominationDbo struct {
	ID                 string         `firestore:"id"`
	SourceMemberUID    string         `firestore:"sourceMemberUID"`
	SourceSpaceID      string         `firestore:"sourceSpaceID"`
	SourceNominationID string         `firestore:"sourceNominationID"`
	Recipient          PublicIdentity `firestore:"recipient"`
	Nominator          PublicIdentity `firestore:"nominator"`
	Reason             string         `firestore:"reason"`
	Relationship       string         `firestore:"relationship,omitempty"`
	Roles              []string       `firestore:"roles,omitempty"`
	StartedAt          time.Time      `firestore:"startedAt"`
	EligibilityUntil   time.Time      `firestore:"eligibilityUntil"`
	Approved           bool           `firestore:"approved"`
}

func MemberRecord(uid string) record.Record {
	return record.NewRecordWithData(record.NewKeyWithParentAndID(globalExtensionKey(), MembersCollection, uid), new(MemberDbo))
}
func NominationKey(spaceID, id string) *record.Key {
	s := record.NewKeyWithID(SpacesCollection, spaceID)
	e := record.NewKeyWithParentAndID(s, ExtensionCollection, "top7")
	return record.NewKeyWithParentAndID(e, NominationsCollection, id)
}
func NominationRecord(spaceID, id string) record.Record {
	return record.NewRecordWithData(NominationKey(spaceID, id), new(NominationDbo))
}
func PublicPersonRecord(id string) record.Record {
	return record.NewRecordWithData(record.NewKeyWithParentAndID(globalExtensionKey(), PublicPeopleCollection, id), new(PublicPersonDbo))
}
func PublicMemberRecord(id string) record.Record {
	return record.NewRecordWithData(record.NewKeyWithParentAndID(globalExtensionKey(), PublicMembersCollection, id), new(PublicMemberDbo))
}
func PublicNominationRecord(id string) record.Record {
	return record.NewRecordWithData(record.NewKeyWithParentAndID(globalExtensionKey(), PublicNominationsCollection, id), new(PublicNominationDbo))
}

func globalExtensionKey() *record.Key { return record.NewKeyWithID(ExtensionCollection, "top7") }
