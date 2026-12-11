import assert from 'assert';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const STATE_FILE = path.join(REPO_ROOT, 'deployment', '.runtime', 'docker-verify-state.json');

function createTestPng(width = 640, height = 480) {
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, c]);
  };
  const rowBytes = width * 3 + 1;
  const raw = Buffer.alloc(rowBytes * height);
  for (let y = 0; y < height; y++) {
    raw[y * rowBytes] = 0;
    for (let x = 0; x < width; x++) {
      const idx = y * rowBytes + 1 + x * 3;
      raw[idx] = 92;
      raw[idx + 1] = 17;
      raw[idx + 2] = 36;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

async function api(baseUrl, p, { method = 'GET', token, body, expectStatus } = {}) {
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}/api/v1${p}`, {
    method,
    headers,
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  if (expectStatus !== undefined) {
    assert.strictEqual(
      res.status,
      expectStatus,
      `${method} ${p} expected HTTP ${expectStatus}, got ${res.status}: ${text}`,
    );
  }
  return { status: res.status, json, text };
}

async function runFullFunctionalVerification(baseUrl) {
  const results = [];
  const record = (name, detail = 'OK') => results.push({ name, status: 'PASS', detail });

  // 1 & 2 & 3. Frontend startup, Backend startup, DB connectivity
  const webHealth = await fetch(`${baseUrl}/api/health`);
  assert.strictEqual(webHealth.status, 200);
  record('1. Frontend startup & /api/health', `HTTP ${webHealth.status}`);

  const apiHealth = await api(baseUrl, '/health', { expectStatus: 200 });
  assert.strictEqual(apiHealth.json.status, 'ok');
  record('2-3. Backend startup & DB connectivity', JSON.stringify(apiHealth.json));

  // Verify Swagger docs disabled in production Docker image
  const docsRes = await fetch(`${baseUrl}/api/docs`);
  assert.ok(docsRes.status === 404, `Expected Swagger disabled (404), got ${docsRes.status}`);

  // 4. Authentication & logout
  const uniq = Date.now();
  const hostAEmail = `docker.hosta.${uniq}@utsavly.test`;
  const hostBEmail = `docker.hostb.${uniq}@utsavly.test`;
  const regA = await api(baseUrl, '/auth/register', {
    method: 'POST',
    body: { fullName: 'Docker Host A', email: hostAEmail, password: 'DockerPassword123!' },
    expectStatus: 201,
  });
  const regB = await api(baseUrl, '/auth/register', {
    method: 'POST',
    body: { fullName: 'Docker Host B', email: hostBEmail, password: 'DockerPassword123!' },
    expectStatus: 201,
  });
  const tokenA = regA.json.accessToken;
  const refreshA = regA.json.refreshToken;
  const tokenB = regB.json.accessToken;

  const refreshRes = await api(baseUrl, '/auth/refresh', {
    method: 'POST',
    body: { refreshToken: refreshA },
    expectStatus: 200,
  });
  await api(baseUrl, '/auth/logout', {
    method: 'POST',
    body: { refreshToken: refreshRes.json.refreshToken },
    expectStatus: 200,
  });
  await api(baseUrl, '/auth/refresh', {
    method: 'POST',
    body: { refreshToken: refreshRes.json.refreshToken },
    expectStatus: 401,
  });
  const loginA = await api(baseUrl, '/auth/login', {
    method: 'POST',
    body: { email: hostAEmail, password: 'DockerPassword123!' },
    expectStatus: 200,
  });
  const activeTokenA = loginA.json.accessToken;
  record('4. Authentication, refresh rotation & logout revocation', hostAEmail);

  // 5 & 6. Event creation & editing
  const start = new Date(Date.now() + 7 * 86400000).toISOString();
  const end = new Date(Date.now() + 9 * 86400000).toISOString();
  const evA = await api(baseUrl, '/events', {
    method: 'POST',
    token: activeTokenA,
    body: {
      eventType: 'WEDDING',
      title: `Docker Wedding ${uniq}`,
      hostNames: 'Sharma & Gupta Families',
      startDate: start,
      endDate: end,
      city: 'Jaipur',
      defaultMaxGuests: 3,
    },
    expectStatus: 201,
  });
  const eventId = evA.json.id;
  await api(baseUrl, `/events/${eventId}`, {
    method: 'PATCH',
    token: activeTokenA,
    body: { city: 'Udaipur' },
    expectStatus: 200,
  });
  record('5-6. Event creation & editing', `Event ${eventId} updated city to Udaipur`);

  // 15. Image uploads (valid PNG + reject spoofed non-image)
  const badForm = new FormData();
  badForm.append('file', new Blob([Buffer.from('not an image')], { type: 'text/plain' }), 'evil.txt');
  badForm.append('eventId', eventId);
  await api(baseUrl, '/media/upload', {
    method: 'POST',
    token: activeTokenA,
    body: badForm,
    expectStatus: 400,
  });

  const pngBuf = createTestPng(640, 480);
  const uploadForm = new FormData();
  uploadForm.append('file', new Blob([pngBuf], { type: 'image/png' }), 'couple.png');
  uploadForm.append('eventId', eventId);
  uploadForm.append('purpose', 'invitation_cover');
  const uploaded = await api(baseUrl, '/media/upload', {
    method: 'POST',
    token: activeTokenA,
    body: uploadForm,
    expectStatus: 201,
  });
  const uploadUrl = uploaded.json.publicUrl;
  assert.ok(uploadUrl.startsWith('/uploads/'));
  const imgFetch = await fetch(`${baseUrl}${uploadUrl}`);
  assert.strictEqual(imgFetch.status, 200);
  record('15. Image upload validation & container serving', uploadUrl);

  // 7. Theme selection, crop persistence & publishing
  const themes = await api(baseUrl, '/templates/themes', { expectStatus: 200 });
  const royal = themes.json.find((t) => !t.isPremium) || themes.json[0];
  await api(baseUrl, `/events/${eventId}/invitation`, {
    method: 'PATCH',
    token: activeTokenA,
    body: {
      themeId: royal.id,
      headline: 'With Joy We Celebrate',
      coverImageUrl: uploadUrl,
      coverImageSettings: {
        originalImageUrl: uploadUrl,
        focalX: 52,
        focalY: 24,
        zoom: 1.25,
        rotation: 0,
        fitMode: 'fill',
        layout: 'portrait-hero',
        aspectPreset: 'portrait',
        naturalWidth: 640,
        naturalHeight: 480,
      },
    },
    expectStatus: 200,
  });
  await api(baseUrl, `/events/${eventId}/invitation/publish`, {
    method: 'POST',
    token: activeTokenA,
    expectStatus: 201,
  });
  record('7. Invitation theme, crop settings & publishing', royal.slug);

  // 12. Functions visibility (published vs unpublished)
  await api(baseUrl, `/events/${eventId}/functions`, {
    method: 'POST',
    token: activeTokenA,
    body: {
      title: 'Sangeet Evening',
      functionDate: start,
      startTime: '19:30',
      isPublished: true,
    },
    expectStatus: 201,
  });
  await api(baseUrl, `/events/${eventId}/functions`, {
    method: 'POST',
    token: activeTokenA,
    body: {
      title: 'Private Host Rehearsal',
      functionDate: start,
      startTime: '15:00',
      isPublished: false,
    },
    expectStatus: 201,
  });

  // 13. Private planning tasks
  const secretTaskTitle = `Pay Caterer Deposit ${uniq}`;
  await api(baseUrl, `/events/${eventId}/planning/tasks`, {
    method: 'POST',
    token: activeTokenA,
    body: { title: secretTaskTitle, priority: 'HIGH' },
    expectStatus: 201,
  });

  // 14. Wishlist gift item
  const gift = await api(baseUrl, `/events/${eventId}/gifts`, {
    method: 'POST',
    token: activeTokenA,
    body: { title: 'Silver Tea Set', category: 'Home', quantity: 1 },
    expectStatus: 201,
  });
  const giftId = gift.json.id;

  // 8 & 9. Household creation & token access
  const hh = await api(baseUrl, `/events/${eventId}/households`, {
    method: 'POST',
    token: activeTokenA,
    body: { householdName: 'Mehta Household', maxAttendees: 3, guestGroup: 'Friends' },
    expectStatus: 201,
  });
  const householdId = hh.json.id;
  const share = await api(baseUrl, `/events/${eventId}/households/${householdId}/share`, {
    token: activeTokenA,
    expectStatus: 200,
  });
  const inviteToken = share.json.inviteToken || share.json.inviteUrl.split('/invite/')[1];
  assert.ok(inviteToken && inviteToken.length >= 20);
  assert.ok(share.json.eventUrl && share.json.inviteUrl.includes('/' + share.json.eventSlug + '/'));

  const publicEventPage = await api(baseUrl, `/public/event/${share.json.eventSlug}`, { expectStatus: 200 });
  assert.ok(publicEventPage.json.event && !publicEventPage.text.includes(secretTaskTitle));

  const guestBySlug = await api(
    baseUrl,
    `/public/event/${share.json.eventSlug}/guest/${share.json.inviteSlug}`,
    { expectStatus: 200 },
  );
  assert.strictEqual(guestBySlug.json.household.householdName, 'Mehta Household');

  const ssrEventPage = await fetch(`${baseUrl}/${share.json.eventSlug}`);
  assert.strictEqual(ssrEventPage.status, 200);
  const ssrGuestPage = await fetch(`${baseUrl}/${share.json.eventSlug}/${share.json.inviteSlug}`);
  assert.strictEqual(ssrGuestPage.status, 200);

  const guestInvite = await api(baseUrl, `/public/invite/${inviteToken}`, { expectStatus: 200 });
  assert.strictEqual(guestInvite.json.design.coverImageUrl, uploadUrl);
  assert.strictEqual(guestInvite.json.design.coverImageSettings.focalY, 24);
  assert.ok(!guestInvite.text.includes(secretTaskTitle), 'Private planning task leaked to guest response');
  const fnTitles = guestInvite.json.functions.map((f) => f.title);
  assert.ok(fnTitles.includes('Sangeet Evening'));
  assert.ok(!fnTitles.includes('Private Host Rehearsal'));
  record('8-9-12-13. Household token access, function visibility & private task isolation', `Token ${inviteToken.slice(0, 8)}...`);

  // 10 & 11. RSVP submission with flexible adult/child counts (no household allowance rejection)
  await api(baseUrl, `/public/invite/${inviteToken}/rsvp`, {
    method: 'POST',
    body: { status: 'ACCEPTED', adultsCount: 5, childrenCount: 2 },
    expectStatus: 201,
  });
  await api(baseUrl, `/public/invite/${inviteToken}/rsvp`, {
    method: 'POST',
    body: { status: 'ACCEPTED', adultsCount: 2, childrenCount: 1 },
    expectStatus: 201,
  });
  record('10-11. Flexible RSVP adult/child submission', '5 adults + 2 children and 2 adults + 1 child accepted');

  // 14. Wishlist reserve without payment
  await api(baseUrl, `/public/invite/${inviteToken}/gifts/${giftId}/intent`, {
    method: 'POST',
    body: { intentType: 'RESERVED' },
    expectStatus: 201,
  });
  record('14. Wishlist reservation without payment processing', `Gift ${giftId} reserved`);

  // 17. Event tenant isolation
  await api(baseUrl, `/events/${eventId}`, { token: tokenB, expectStatus: 403 });
  await api(baseUrl, `/events/${eventId}/households`, { token: tokenB, expectStatus: 403 });
  await api(baseUrl, `/events/${eventId}/planning/tasks`, { token: tokenB, expectStatus: 403 });
  await api(baseUrl, `/events/${eventId}/households`, { expectStatus: 401 });
  record('17. Event tenant isolation & auth enforcement', 'Cross-tenant & unauth blocked (403/401)');

  // 18. Create second household for revocation test (keep first active for restart persistence check!)
  const hhRevoke = await api(baseUrl, `/events/${eventId}/households`, {
    method: 'POST',
    token: activeTokenA,
    body: { householdName: 'Revoked Household', maxAttendees: 2 },
    expectStatus: 201,
  });
  const shareRevoke = await api(baseUrl, `/events/${eventId}/households/${hhRevoke.json.id}/share`, {
    token: activeTokenA,
    expectStatus: 200,
  });
  const revokedToken = shareRevoke.json.inviteToken || shareRevoke.json.inviteUrl.split('/invite/')[1];
  await api(baseUrl, `/events/${eventId}/households/${hhRevoke.json.id}/revoke-token`, {
    method: 'POST',
    token: activeTokenA,
    expectStatus: 201,
  });
  await api(baseUrl, `/public/invite/${revokedToken}`, { expectStatus: 410 });
  record('18. Guest access token revocation', 'Revoked token returned HTTP 410 Gone');

  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(
    STATE_FILE,
    JSON.stringify({ hostAEmail, eventId, inviteToken, revokedToken, uploadUrl, createdAt: new Date().toISOString() }, null, 2),
  );

  console.log(JSON.stringify({ mode: 'functional', passed: results.length, results }, null, 2));
}

async function verifyPersistence(baseUrl) {
  assert.ok(fs.existsSync(STATE_FILE), 'Missing docker-verify-state.json from initial functional pass');
  const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));

  const login = await api(baseUrl, '/auth/login', {
    method: 'POST',
    body: { email: state.hostAEmail, password: 'DockerPassword123!' },
    expectStatus: 200,
  });
  const ev = await api(baseUrl, `/events/${state.eventId}`, {
    token: login.json.accessToken,
    expectStatus: 200,
  });
  assert.strictEqual(ev.json.city, 'Udaipur');

  const guest = await api(baseUrl, `/public/invite/${state.inviteToken}`, { expectStatus: 200 });
  assert.strictEqual(guest.json.rsvp.status, 'ACCEPTED');
  assert.strictEqual(guest.json.design.coverImageUrl, state.uploadUrl);

  const img = await fetch(`${baseUrl}${state.uploadUrl}`);
  assert.strictEqual(img.status, 200);

  await api(baseUrl, `/public/invite/${state.revokedToken}`, { expectStatus: 410 });

  console.log(
    JSON.stringify(
      {
        mode: 'persistence-after-restart',
        status: 'PASS',
        verifiedEventId: state.eventId,
        verifiedUploadUrl: state.uploadUrl,
      },
      null,
      2,
    ),
  );
}

const args = process.argv.slice(2);
const isPersistence = args.includes('--verify-persistence');
const baseUrl = (args.find((a) => a.startsWith('http')) || 'http://localhost:13000').replace(/\/$/, '');

(isPersistence ? verifyPersistence(baseUrl) : runFullFunctionalVerification(baseUrl)).catch((err) => {
  console.error(err);
  process.exit(1);
});
