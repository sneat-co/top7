// Copyright (c) 2026 Sneat.app
package facade4top7

import (
	"context"
	"errors"
	"github.com/dal-go/dalgo/dal"
	"github.com/sneat-co/top7/backend/models4top7"
	"time"
)

const SeatCount = 7

var (
	ErrUnauthorized       = errors.New("authentication required")
	ErrForbidden          = errors.New("forbidden")
	ErrNotFound           = errors.New("not found")
	ErrConflict           = errors.New("nomination changed; reload the board")
	ErrInvalidSeat        = errors.New("seat must be between 1 and 7")
	ErrDuplicateContact   = errors.New("contact already occupies another seat")
	ErrPhoneRequired      = errors.New("verified phone required")
	ErrMembershipRequired = errors.New("active paid membership required")
	ErrBoundToOtherSpace  = errors.New("top 7 is bound to another Space")
	ErrInvalidRequest     = errors.New("invalid request")
)

type AuthenticatedUser struct {
	UID           string
	PhoneVerified bool
	Disabled      bool
}
type Authenticator interface {
	Authenticate(context.Context, string) (AuthenticatedUser, error)
}
type Authorization interface {
	AuthorizeSpace(context.Context, dal.ReadTransaction, string, string) error
	AuthorizeContact(context.Context, dal.ReadTransaction, string, string, string) error
}
type Eligibility struct {
	CanNominate      bool       `json:"canNominate"`
	Reason           string     `json:"reason,omitempty"`
	PhoneVerified    bool       `json:"phoneVerified"`
	MembershipActive bool       `json:"membershipActive"`
	PaidUntil        *time.Time `json:"paidUntil,omitempty"`
}
type Slot struct {
	Seat       int         `json:"seat"`
	Nomination *Nomination `json:"nomination,omitempty"`
}
type Nomination struct {
	ID           string    `json:"id"`
	ContactID    string    `json:"contactID"`
	DisplayName  string    `json:"displayName"`
	Reason       string    `json:"reason"`
	Relationship string    `json:"relationship,omitempty"`
	Tags         []string  `json:"tags,omitempty"`
	CreatedAt    time.Time `json:"createdAt"`
}
type Board struct {
	Slots        [7]Slot     `json:"slots"`
	Eligibility  Eligibility `json:"eligibility"`
	BoundSpaceID string      `json:"boundSpaceID,omitempty"`
}
type NominateRequest struct {
	SpaceID              string   `json:"spaceID"`
	Seat                 int      `json:"seat"`
	ExpectedNominationID *string  `json:"expectedNominationID"`
	ContactID            string   `json:"contactID"`
	DisplayName          string   `json:"displayName"`
	Reason               string   `json:"reason,omitempty"`
	Relationship         string   `json:"relationship,omitempty"`
	Tags                 []string `json:"tags,omitempty"`
}
type RemoveRequest struct {
	SpaceID              string `json:"spaceID"`
	Seat                 int    `json:"seat"`
	ExpectedNominationID string `json:"expectedNominationID"`
}
type PublicPersonResponse struct {
	Person      PublicPerson             `json:"person"`
	Nominations []PublicPersonNomination `json:"nominations"`
}
type PublicPersonNomination struct {
	ID           string                     `json:"id"`
	Nominator    models4top7.PublicIdentity `json:"nominator"`
	Reason       string                     `json:"reason"`
	Relationship string                     `json:"relationship,omitempty"`
	Roles        []string                   `json:"roles,omitempty"`
	StartedAt    time.Time                  `json:"startedAt"`
}
type PublicPerson struct {
	ID                    string   `json:"id"`
	DisplayName           string   `json:"displayName"`
	Headline              string   `json:"headline,omitempty"`
	Location              string   `json:"location,omitempty"`
	Roles                 []string `json:"roles,omitempty"`
	ActiveNominationCount int      `json:"activeNominationCount"`
}
type PublicMemberResponse struct {
	Member models4top7.PublicIdentity `json:"member"`
	Seats  []PublicMemberSeat         `json:"seats"`
}
type PublicMemberSeat struct {
	Seat         int                        `json:"seat"`
	NominationID string                     `json:"nominationId"`
	Recipient    models4top7.PublicIdentity `json:"recipient"`
	Reason       string                     `json:"reason"`
	StartedAt    time.Time                  `json:"startedAt"`
}
type PublicNominationResponse struct {
	Nomination PublicNomination `json:"nomination"`
}
type PublicNomination struct {
	ID           string                     `json:"id"`
	Recipient    models4top7.PublicIdentity `json:"recipient"`
	Nominator    models4top7.PublicIdentity `json:"nominator"`
	Reason       string                     `json:"reason"`
	Relationship string                     `json:"relationship,omitempty"`
	Roles        []string                   `json:"roles,omitempty"`
	StartedAt    time.Time                  `json:"startedAt"`
}
