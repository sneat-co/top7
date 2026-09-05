const PROJECT = process.env.PROJECT_ID || 'demo-local-sneat-app';
const FS = process.env.FIRESTORE_EMULATOR || '127.0.0.1:8080';
const AUTH = process.env.AUTH_EMULATOR || '127.0.0.1:9099';

export const PASSWORD = 'Top7-e2e-password';

function assertEmulatorEnvironment(): void {
  if (!PROJECT.startsWith('demo-'))
    throw new Error(`Refusing non-demo Firebase project: ${PROJECT}`);
  for (const [name, host] of [
    ['FIRESTORE_EMULATOR', FS],
    ['AUTH_EMULATOR', AUTH],
  ]) {
    if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host))
      throw new Error(`Refusing non-loopback ${name}: ${host}`);
  }
}

const toValue = (value) => {
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return { integerValue: String(value) };
  if (Array.isArray(value))
    return { arrayValue: { values: value.map(toValue) } };
  if (value && typeof value === 'object')
    return { mapValue: { fields: toFields(value) } };
  return { nullValue: null };
};
const toFields = (value) =>
  Object.fromEntries(
    Object.entries(value).map(([key, field]) => [key, toValue(field)]),
  );

async function writeDoc(path, value) {
  const response = await fetch(
    `http://${FS}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer owner',
      },
      body: JSON.stringify({ fields: toFields(value) }),
    },
  );
  if (!response.ok)
    throw new Error(`${path}: ${response.status} ${await response.text()}`);
}

async function auth(endpoint, email) {
  return fetch(
    `http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${endpoint}?key=emulator-does-not-need-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password: PASSWORD,
        returnSecureToken: true,
      }),
    },
  );
}

export async function seed() {
  assertEmulatorEnvironment();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const email = `top7-${suffix}@example.test`;
  const spaceID = `t7_${Date.now().toString(36)}_${suffix.slice(-6)}`;
  const contactID = `top7_e2e_recipient_${suffix}`;
  const replacementContactID = `top7_e2e_replacement_${suffix}`;
  const phoneNumber = `+1555${Math.floor(Math.random() * 10_000_000)
    .toString()
    .padStart(7, '0')}`;
  let response = await auth('signUp', email);
  if (!response.ok) throw new Error(await response.text());
  let user = await response.json();
  const phoneResponse = await fetch(
    `http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update?key=emulator-does-not-need-api-key`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer owner',
      },
      body: JSON.stringify({
        localId: user.localId,
        phoneNumber,
        returnSecureToken: true,
      }),
    },
  );
  if (!phoneResponse.ok) throw new Error(await phoneResponse.text());
  response = await auth('signInWithPassword', email);
  if (!response.ok) throw new Error(await response.text());
  user = await response.json();

  const now = new Date();
  await writeDoc(`spaces/${spaceID}`, {
    title: 'Top 7 E2E Space',
    type: 'family',
    status: 'active',
    userIDs: [user.localId],
    createdAt: now,
    createdBy: user.localId,
    updatedAt: now,
    updatedBy: user.localId,
  });
  await writeDoc(`users/${user.localId}`, {
    email,
    emailVerified: false,
    isAnonymous: false,
    spaceIDs: [spaceID],
    defaultSpaceRef: spaceID,
    spaces: {
      [spaceID]: {
        type: 'family',
        title: 'Top 7 E2E Space',
        status: 'active',
        userContactID: 'self',
        roles: ['owner'],
      },
    },
  });
  await writeDoc(`spaces/${spaceID}/ext/contactus/contacts/${contactID}`, {
    type: 'person',
    title: 'Top7 integration recipient',
    status: 'active',
    parentID: '',
    parentContactID: '',
    gender: 'unknown',
    ageGroup: 'unknown',
    relatedIDs: ['-'],
    createdAt: now,
    createdBy: user.localId,
  });
  await writeDoc(
    `spaces/${spaceID}/ext/contactus/contacts/${replacementContactID}`,
    {
      type: 'person',
      title: 'Top7 integration replacement',
      status: 'active',
      parentID: '',
      parentContactID: '',
      gender: 'unknown',
      ageGroup: 'unknown',
      relatedIDs: ['-'],
      createdAt: now,
      createdBy: user.localId,
    },
  );
  await writeDoc(`spaces/${spaceID}/ext/contactus`, {
    contacts: {
      [contactID]: {
        type: 'person',
        title: 'Top7 integration recipient',
        status: 'active',
        gender: 'unknown',
        ageGroup: 'unknown',
      },
      [replacementContactID]: {
        type: 'person',
        title: 'Top7 integration replacement',
        status: 'active',
        gender: 'unknown',
        ageGroup: 'unknown',
      },
    },
  });
  await writeDoc(`ext/top7/members/${user.localId}`, {
    membershipActive: true,
    paidUntil: new Date(now.getTime() + 60 * 60 * 1000),
  });
  return {
    uid: user.localId,
    email,
    idToken: user.idToken,
    refreshToken: user.refreshToken,
    spaceID,
    contactID,
    replacementContactID,
  };
}
