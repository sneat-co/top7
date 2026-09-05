import { expect, test } from '@playwright/test';
import { PASSWORD, seed } from './support/seed';

const reason =
  'This integration recipient made the test journey meaningfully better.';
const replacementReason =
  'This integration replacement proved the replacement journey persists.';

interface FirestoreValue {
  readonly stringValue?: string;
  readonly timestampValue?: string;
  readonly arrayValue?: { readonly values?: readonly FirestoreValue[] };
  readonly mapValue?: { readonly fields?: FirestoreFields };
}

type FirestoreFields = Readonly<Record<string, FirestoreValue>>;

interface FirestoreDocument {
  readonly fields?: FirestoreFields;
}

interface FirestoreCollection {
  readonly documents?: readonly FirestoreDocument[];
}

async function firestoreJSON<T>(path: string): Promise<T> {
  const response = await fetch(
    `http://127.0.0.1:8080/v1/projects/demo-local-sneat-app/databases/(default)/documents/${path}`,
    { headers: { Authorization: 'Bearer owner' } },
  );
  expect(response.ok).toBeTruthy();
  return response.json() as Promise<T>;
}

function nominationByContact(
  collection: FirestoreCollection,
  contactID: string,
): FirestoreDocument | undefined {
  return collection.documents?.find(
    (document) => document.fields?.['contactID']?.stringValue === contactID,
  );
}

function activeSeatCount(member: FirestoreDocument): number {
  const seats = member.fields?.['seats']?.arrayValue?.values ?? [];
  return seats.filter(
    (seat) => seat.mapValue?.fields?.['nominationID']?.stringValue,
  ).length;
}

test('creates, replaces, and removes persisted nominations through the real Top 7 API', async ({
  page,
}) => {
  test.setTimeout(90_000);
  test.skip(
    process.env['TOP7_EMULATOR_E2E'] !== '1',
    'Requires loopback emulators.',
  );
  const user = await seed();
  await page.goto('/login');
  await expect(page.getByText('Sign in with your Sneat account.')).toBeVisible();
  await expect(page.getByText(/free to use|open source/i)).toHaveCount(0);
  await page.locator('ion-segment-button[value="in"]').click();
  await page.locator('ion-input[name="email"] input').fill(user.email);
  await page.locator('ion-input[type="password"] input').fill(PASSWORD);
  await page.getByRole('button', { name: /Sign in.*with password/ }).click();
  await expect(
    page.getByText(/You are already signed in|My Top 7/),
  ).toBeVisible();
  await page.goto(`/space/family/${user.spaceID}/top7`);

  await expect(page.getByText('0/7')).toBeVisible();
  await page.getByRole('button', { name: 'Choose person' }).first().click();
  await page.getByText('Top7 integration recipient', { exact: true }).click();
  await page
    .locator('ion-modal')
    .getByRole('button', { name: 'Choose', exact: true })
    .click();
  await page.getByLabel('Why they earned this seat').fill(reason);
  await page
    .getByLabel('How you worked together (optional)')
    .fill('Engineering mentor');
  await page.getByRole('button', { name: 'Save seat' }).click();

  await expect(page.getByText('1/7')).toBeVisible();
  await page.reload();
  await expect(page.getByText('1/7')).toBeVisible();
  await expect(
    page.getByText('Top7 integration recipient', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(`“${reason}”`)).toBeVisible();

  let nominations = await firestoreJSON<FirestoreCollection>(
    `spaces/${user.spaceID}/ext/top7/nominations`,
  );
  const original = nominationByContact(nominations, user.contactID);
  expect(original?.fields?.['reason']?.stringValue).toBe(reason);
  expect(original?.fields?.['endedAt']).toBeUndefined();
  let member = await firestoreJSON<FirestoreDocument>(
    `ext/top7/members/${user.uid}`,
  );
  expect(activeSeatCount(member)).toBe(1);

  await page.getByRole('button', { name: 'Replace' }).first().click();
  await page.getByText('Top7 integration replacement', { exact: true }).click();
  await page
    .locator('ion-modal')
    .getByRole('button', { name: 'Choose', exact: true })
    .click();
  await page.getByLabel('Why they earned this seat').fill(replacementReason);
  await page.getByRole('button', { name: 'Save seat' }).click();
  await expect(page.getByText(`“${replacementReason}”`)).toBeVisible();

  nominations = await firestoreJSON<FirestoreCollection>(
    `spaces/${user.spaceID}/ext/top7/nominations`,
  );
  expect(
    nominationByContact(nominations, user.contactID)?.fields?.['endedAt']
      ?.timestampValue,
  ).toBeTruthy();
  const replacement = nominationByContact(
    nominations,
    user.replacementContactID,
  );
  expect(replacement?.fields?.['reason']?.stringValue).toBe(replacementReason);
  expect(replacement?.fields?.['endedAt']).toBeUndefined();
  member = await firestoreJSON<FirestoreDocument>(
    `ext/top7/members/${user.uid}`,
  );
  expect(activeSeatCount(member)).toBe(1);

  await page.getByRole('button', { name: 'Remove' }).first().click();
  await expect(page.getByText('0/7')).toBeVisible();
  nominations = await firestoreJSON<FirestoreCollection>(
    `spaces/${user.spaceID}/ext/top7/nominations`,
  );
  expect(
    nominationByContact(nominations, user.replacementContactID)?.fields?.[
      'endedAt'
    ]?.timestampValue,
  ).toBeTruthy();
  member = await firestoreJSON<FirestoreDocument>(
    `ext/top7/members/${user.uid}`,
  );
  expect(activeSeatCount(member)).toBe(0);
});
