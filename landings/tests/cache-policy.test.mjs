import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PUBLIC_TTL_SECONDS,
  cacheTtl,
  canCache,
  isAppPath,
  isProfessionalPublicPath,
  isPublicPath,
  isStaticAssetPath,
} from '../cache-policy.js';
import { serializeJsonLd } from '../json-ld.js';
import {
  isPublicMemberResponse,
  isPublicNominationResponse,
  isPublicPersonResponse,
} from '../src/lib/public-api.ts';

test('public SSR routes are explicit and app routes stay outside the cache', () => {
  assert.equal(isPublicPath('/'), true);
  assert.equal(isPublicPath('/people/person-1'), true);
  assert.equal(isPublicPath('/members/member-1/'), true);
  assert.equal(isPublicPath('/nominations/nomination-1'), true);
  assert.equal(isPublicPath('/app'), false);
  assert.equal(isPublicPath('/space/private/top7'), false);
  assert.equal(isStaticAssetPath('/_astro/page.css'), true);
  assert.equal(isStaticAssetPath('/images/sailing-team-mike-knibbs.jpg'), true);
  assert.equal(isStaticAssetPath('/index.app.html'), false);
  assert.equal(isStaticAssetPath('/robots.txt'), false);
});

test('production TTL stays constitutional while local expiry can be exercised quickly', () => {
  assert.equal(cacheTtl('https://mytop7.team/', '1'), 180);
  assert.equal(cacheTtl('http://127.0.0.1:4337/', '1'), 1);
  assert.equal(cacheTtl('http://localhost:4337/', '999'), 180);
});

test('only known application paths can receive the Angular shell', () => {
  assert.equal(isAppPath('/app'), true);
  assert.equal(isAppPath('/login'), true);
  assert.equal(isAppPath('/sign-in-from-email-link'), true);
  assert.equal(isAppPath('/signed-out'), true);
  assert.equal(isAppPath('/space/work/top7'), true);
  assert.equal(isAppPath('/my/settings'), true);
  assert.equal(isAppPath('/anything-else'), false);
});

test('professional public routes can be excluded from the secondary product', () => {
  assert.equal(isProfessionalPublicPath('/people/person-1'), true);
  assert.equal(isProfessionalPublicPath('/members/member-1'), true);
  assert.equal(isProfessionalPublicPath('/nominations/nom-1'), true);
  assert.equal(isProfessionalPublicPath('/methodology'), true);
  assert.equal(isProfessionalPublicPath('/methodology/'), true);
  assert.equal(isProfessionalPublicPath('/privacy'), false);
});

test('only successful cookie-free GET HTML is cacheable', () => {
  const get = new Request('https://mytop7.team/people/one');
  assert.equal(
    canCache(
      get,
      new Response('<h1>One</h1>', {
        headers: { 'content-type': 'text/html' },
      }),
    ),
    true,
  );
  assert.equal(
    canCache(
      get,
      new Response('missing', {
        status: 404,
        headers: { 'content-type': 'text/html' },
      }),
    ),
    false,
  );
  assert.equal(
    canCache(
      get,
      new Response('error', {
        status: 503,
        headers: { 'content-type': 'text/html' },
      }),
    ),
    false,
  );
  assert.equal(
    canCache(
      get,
      new Response('{}', { headers: { 'content-type': 'application/json' } }),
    ),
    false,
  );
  assert.equal(
    canCache(
      get,
      new Response('<h1>Private</h1>', {
        headers: { 'content-type': 'text/html', 'set-cookie': 'session=x' },
      }),
    ),
    false,
  );
  assert.equal(
    canCache(
      new Request(get, { method: 'HEAD' }),
      new Response('', { headers: { 'content-type': 'text/html' } }),
    ),
    false,
  );
  assert.equal(PUBLIC_TTL_SECONDS, 180);
});

test('JSON-LD cannot be terminated by public profile text', () => {
  const value = serializeJsonLd({
    name: '</script><script>alert(1)</script>',
    company: 'A&B',
  });
  assert.equal(value.includes('</script>'), false);
  assert.equal(value.includes('<script>'), false);
  assert.equal(value.includes('A&B'), false);
  assert.match(value, /\\u003c\/script\\u003e/);
});

test('public DTO validation accepts only bounded allowlisted projections', () => {
  const person = {
    person: { id: 'person-1', displayName: 'Jane', activeNominationCount: 1 },
    nominations: [
      {
        id: 'nom-1',
        nominator: { id: 'member-1', displayName: 'Alex' },
        reason: 'A precise and thoughtful collaborator.',
        startedAt: '2026-09-05T12:00:00Z',
      },
    ],
  };
  assert.equal(isPublicPersonResponse(person), true);
  assert.equal(
    isPublicPersonResponse({
      ...person,
      person: { ...person.person, email: 'private@example.com' },
    }),
    false,
  );
  assert.equal(
    isPublicPersonResponse({
      ...person,
      person: { ...person.person, activeNominationCount: 101 },
      nominations: Array(100).fill(person.nominations[0]),
    }),
    true,
  );
  assert.equal(
    isPublicPersonResponse({
      ...person,
      nominations: Array(101).fill(person.nominations[0]),
    }),
    false,
  );
  assert.equal(
    isPublicMemberResponse({
      member: { id: 'member-1', displayName: 'Alex' },
      seats: [],
    }),
    true,
  );
  assert.equal(
    isPublicNominationResponse({
      nomination: {
        ...person.nominations[0],
        recipient: { id: 'person-1', displayName: 'Jane' },
      },
    }),
    true,
  );
});
