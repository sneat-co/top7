// Copyright (c) 2026 Sneat.app
package models4top7

import (
	"github.com/dal-go/record"
	"time"
)

const (
	MembersCollection           = "top7Members"
	SpacesCollection            = "spaces"
	ExtensionCollection         = "ext"
	NominationsCollection       = "nominations"
	PublicPeopleCollection      = "top7PublicPeople"
	PublicMembersCollection     = "top7PublicMembers"
	PublicNominationsCollection = "top7PublicNominations"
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
	SpaceID      string     `firestore:"spaceID" json:"-"`
	MemberUID    string     `firestore:"memberUID" json:"-"`
	Seat         int        `firestore:"seat" json:"seat"`
	ContactID    string     `firestore:"contactID" json:"contactID"`
	DisplayName  string     `firestore:"displayName" json:"displayName"`
	Reason       string     `firestore:"reason,omitempty" json:"reason,omitempty"`
	Relationship string     `firestore:"relationship,omitempty" json:"relationship,omitempty"`
	Tags         []string   `firestore:"tags,omitempty" json:"tags,omitempty"`
	CreatedAt    time.Time  `firestore:"createdAt" json:"createdAt"`
	EndedAt      *time.Time `firestore:"endedAt,omitempty" json:"endedAt,omitempty"`
}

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
	SourceMemberUID    string         `firestore:"sourceMemberUID" json:"-"`
	SourceSpaceID      string         `firestore:"sourceSpaceID" json:"-"`
	SourceNominationID string         `firestore:"sourceNominationID" json:"-"`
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
	Seat             int            `firestore:"seat" json:"seat"`
	NominationID     string         `firestore:"nominationID" json:"nominationId"`
	Recipient        PublicIdentity `firestore:"recipient" json:"recipient"`
	Reason           string         `firestore:"reason" json:"reason"`
	StartedAt        time.Time      `firestore:"startedAt" json:"startedAt"`
	EligibilityUntil time.Time      `firestore:"eligibilityUntil" json:"-"`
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
	return record.NewRecordWithData(record.NewKeyWithID(MembersCollection, uid), new(MemberDbo))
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
	return record.NewRecordWithData(record.NewKeyWithID(PublicPeopleCollection, id), new(PublicPersonDbo))
}
func PublicMemberRecord(id string) record.Record {
	return record.NewRecordWithData(record.NewKeyWithID(PublicMembersCollection, id), new(PublicMemberDbo))
}
func PublicNominationRecord(id string) record.Record {
	return record.NewRecordWithData(record.NewKeyWithID(PublicNominationsCollection, id), new(PublicNominationDbo))
}
