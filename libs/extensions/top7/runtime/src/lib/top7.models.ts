export type Top7EligibilityAction =
  'sign_in' | 'verify_phone' | 'start_membership' | 'contact_support';

export interface Top7Eligibility {
  readonly canNominate: boolean;
  readonly reason?: string;
  readonly action?: Top7EligibilityAction;
}

export interface Top7Nomination {
  readonly id: string;
  readonly contactID: string;
  readonly displayName: string;
  readonly reason: string;
  readonly relationship?: string;
  readonly tags?: readonly string[];
}

export interface Top7Slot {
  readonly seat: number;
  readonly nomination?: Top7Nomination;
}

export interface Top7Board {
  readonly slots: readonly Top7Slot[];
  readonly eligibility: Top7Eligibility;
  readonly boundSpaceID?: string;
}

export interface Top7NominateRequest {
  readonly spaceID: string;
  readonly seat: number;
  readonly expectedNominationID: string | null;
  readonly contactID: string;
  readonly displayName: string;
  readonly reason: string;
  readonly relationship?: string;
  readonly tags: readonly string[];
}

export interface Top7RemoveRequest {
  readonly spaceID: string;
  readonly seat: number;
  readonly expectedNominationID: string;
}
