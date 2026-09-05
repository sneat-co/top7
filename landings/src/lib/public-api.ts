const DEFAULT_API_ORIGIN = 'https://api.sneat.cloud';
const PUBLIC_FETCH_TIMEOUT_MS = 4_000;

export interface PublicNominationSummary {
  id: string;
  nominator: { id: string; displayName: string };
  reason: string;
  relationship?: string;
  roles?: string[];
  startedAt: string;
}
export interface PublicPersonResponse {
  person: {
    id: string;
    displayName: string;
    headline?: string;
    location?: string;
    roles?: string[];
    activeNominationCount: number;
  };
  nominations: PublicNominationSummary[];
}
export interface PublicMemberResponse {
  member: { id: string; displayName: string };
  seats: Array<{
    seat: number;
    nominationId: string;
    recipient: { id: string; displayName: string };
    reason: string;
    startedAt: string;
  }>;
}
export interface PublicNominationResponse {
  nomination: {
    id: string;
    recipient: { id: string; displayName: string };
    nominator: { id: string; displayName: string };
    reason: string;
    relationship?: string;
    roles?: string[];
    startedAt: string;
  };
}

export class PublicApiError extends Error {
  public status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Json = Record<string, unknown>;
const record = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const exactKeys = (value: Json, allowed: readonly string[]): boolean =>
  Object.keys(value).every((key) =>
    allowed.some((candidate) => candidate.replace(/\?$/, '') === key),
  ) && allowed.filter((key) => !key.endsWith('?')).every((key) => key in value);
const text = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;
const optionalText = (value: unknown): boolean =>
  value === undefined || text(value);
const strings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length <= 12 && value.every(text);
const personRef = (value: unknown): boolean =>
  record(value) &&
  exactKeys(value, ['id', 'displayName']) &&
  text(value.id) &&
  text(value.displayName);

function nominationSummary(value: unknown): value is PublicNominationSummary {
  return (
    record(value) &&
    exactKeys(value, [
      'id',
      'nominator',
      'reason',
      'relationship?',
      'roles?',
      'startedAt',
    ]) &&
    text(value.id) &&
    personRef(value.nominator) &&
    text(value.reason) &&
    optionalText(value.relationship) &&
    (value.roles === undefined || strings(value.roles)) &&
    text(value.startedAt)
  );
}
export function isPublicPersonResponse(
  value: unknown,
): value is PublicPersonResponse {
  if (
    !record(value) ||
    !exactKeys(value, ['person', 'nominations']) ||
    !record(value.person) ||
    !Array.isArray(value.nominations)
  )
    return false;
  const p = value.person;
  return (
    exactKeys(p, [
      'id',
      'displayName',
      'headline?',
      'location?',
      'roles?',
      'activeNominationCount',
    ]) &&
    text(p.id) &&
    text(p.displayName) &&
    optionalText(p.headline) &&
    optionalText(p.location) &&
    (p.roles === undefined || strings(p.roles)) &&
    Number.isInteger(p.activeNominationCount) &&
    Number(p.activeNominationCount) >= 0 &&
    value.nominations.length <= 100 &&
    value.nominations.every(nominationSummary)
  );
}
export function isPublicMemberResponse(
  value: unknown,
): value is PublicMemberResponse {
  if (
    !record(value) ||
    !exactKeys(value, ['member', 'seats']) ||
    !personRef(value.member) ||
    !Array.isArray(value.seats)
  )
    return false;
  return (
    value.seats.length <= 7 &&
    value.seats.every(
      (seat) =>
        record(seat) &&
        exactKeys(seat, [
          'seat',
          'nominationId',
          'recipient',
          'reason',
          'startedAt',
        ]) &&
        Number.isInteger(seat.seat) &&
        Number(seat.seat) >= 1 &&
        Number(seat.seat) <= 7 &&
        text(seat.nominationId) &&
        personRef(seat.recipient) &&
        text(seat.reason) &&
        text(seat.startedAt),
    )
  );
}
export function isPublicNominationResponse(
  value: unknown,
): value is PublicNominationResponse {
  if (
    !record(value) ||
    !exactKeys(value, ['nomination']) ||
    !record(value.nomination)
  )
    return false;
  const n = value.nomination;
  return (
    exactKeys(n, [
      'id',
      'recipient',
      'nominator',
      'reason',
      'relationship?',
      'roles?',
      'startedAt',
    ]) &&
    text(n.id) &&
    personRef(n.recipient) &&
    personRef(n.nominator) &&
    text(n.reason) &&
    optionalText(n.relationship) &&
    (n.roles === undefined || strings(n.roles)) &&
    text(n.startedAt)
  );
}

export async function fetchPublic<T>(
  kind: 'people' | 'members' | 'nominations',
  id: string,
  validate: (value: unknown) => value is T,
  apiOrigin = import.meta.env.PUBLIC_API_ORIGIN || DEFAULT_API_ORIGIN,
): Promise<T> {
  const url = `${apiOrigin.replace(/\/$/, '')}/v0/api4top7/public/${kind}/${encodeURIComponent(id)}`;
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(PUBLIC_FETCH_TIMEOUT_MS),
    });
  } catch {
    throw new PublicApiError(
      503,
      'Public recognition is temporarily unavailable.',
    );
  }
  if (response.status === 404)
    throw new PublicApiError(404, 'This public recognition is not available.');
  if (!response.ok)
    throw new PublicApiError(
      503,
      'Public recognition is temporarily unavailable.',
    );
  let value: unknown;
  try {
    value = await response.json();
  } catch {
    throw new PublicApiError(
      503,
      'Public recognition is temporarily unavailable.',
    );
  }
  if (!validate(value))
    throw new PublicApiError(
      503,
      'Public recognition is temporarily unavailable.',
    );
  return value;
}
