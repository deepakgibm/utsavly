import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Utsavly Comprehensive QA, Security & Business Rules (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let userAToken = '';
  let userARefresh = '';
  let userBToken = '';
  let userCToken = '';
  let userDToken = '';

  let eventA1Id = '';
  let eventA2Id = '';
  let eventB1Id = '';
  let weddingThemeId = '';
  let birthdayThemeId = '';

  let fnMehendiId = '';
  let fnWeddingId = '';
  let fnReceptionId = '';

  let guestAHouseholdId = '';
  let guestAToken = '';
  let guestBHouseholdId = '';
  let guestBToken = '';
  let guestCHouseholdId = '';
  let guestCToken = '';

  let collaboratorMemberId = '';
  let giftSingleId = '';
  let giftPledgeId = '';

  const uniq = Date.now();
  const userAEmail = `qa-usera-${uniq}@utsavly.test`;
  const userBEmail = `qa-userb-${uniq}@utsavly.test`;
  const userCEmail = `qa-userc-${uniq}@utsavly.test`;
  const userDEmail = `qa-userd-${uniq}@utsavly.test`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. Authentication, Validation & Session Lifecycle', () => {
    it('rejects invalid registration payloads (bad email, short password, missing name)', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'not-an-email', fullName: 'A', password: '123' })
        .expect(400);
    });

    it('registers isolated test users A, B, C, D and rejects duplicate email', async () => {
      const rA = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: userAEmail, fullName: 'QA Owner A', password: 'Password123!' })
        .expect(201);
      userAToken = rA.body.accessToken;
      userARefresh = rA.body.refreshToken;

      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: userAEmail, fullName: 'Duplicate A', password: 'Password123!' })
        .expect(409);

      const rB = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: userBEmail, fullName: 'QA Owner B', password: 'Password123!' })
        .expect(201);
      userBToken = rB.body.accessToken;

      const rC = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: userCEmail, fullName: 'QA Collaborator C', password: 'Password123!' })
        .expect(201);
      userCToken = rC.body.accessToken;

      const rD = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: userDEmail, fullName: 'QA Unauthorized D', password: 'Password123!' })
        .expect(201);
      userDToken = rD.body.accessToken;
    });

    it('rejects wrong password and supports refresh rotation + logout revocation', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: userAEmail, password: 'WrongPassword!' })
        .expect(401);

      const ref = await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: userARefresh })
        .expect(200);
      expect(ref.body.accessToken).toBeDefined();
      expect(ref.body.refreshToken).not.toEqual(userARefresh);

      // Reusing old refresh token must fail
      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: userARefresh })
        .expect(401);

      userAToken = ref.body.accessToken;
      userARefresh = ref.body.refreshToken;

      // Protected route without token returns 401
      await request(app.getHttpServer()).get('/api/v1/events').expect(401);
    });

    it('supports forgot-password request without email enumeration and validates reset tokens', async () => {
      const r1 = await request(app.getHttpServer())
        .post('/api/v1/auth/forgot-password')
        .send({ email: userAEmail })
        .expect(200);
      expect(r1.body.requested).toBe(true);

      const r2 = await request(app.getHttpServer())
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'nonexistent@utsavly.test' })
        .expect(200);
      expect(r2.body.requested).toBe(true);

      await request(app.getHttpServer())
        .post('/api/v1/auth/reset-password')
        .send({ token: 'invalid-reset-token-value', newPassword: 'NewPassword123!' })
        .expect(400);
    });
  });

  describe('2. Multi-Event Creation, Functions & Theme Isolation', () => {
    it('creates two independent events for User A and one event for User B', async () => {
      const themesRes = await request(app.getHttpServer())
        .get('/api/v1/templates/themes')
        .expect(200);
      expect(themesRes.body).toHaveLength(2);
      weddingThemeId = themesRes.body.find((t: any) => t.slug === 'ram-mandir-ayodhya')?.id;
      birthdayThemeId = themesRes.body.find((t: any) => t.slug === 'emerald-ivory')?.id;
      expect(weddingThemeId).toBeDefined();
      expect(birthdayThemeId).toBeDefined();

      const start = new Date(Date.now() + 30 * 86400000);
      const evA1 = await request(app.getHttpServer())
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          eventType: 'WEDDING',
          title: 'QA Wedding Event A1',
          hostNames: 'Owner A Family',
          startDate: start.toISOString(),
          endDate: new Date(start.getTime() + 3 * 86400000).toISOString(),
          timezone: 'Asia/Kolkata',
          city: 'Udaipur',
          themeId: weddingThemeId,
          defaultMaxGuests: 4,
          functions: [
            {
              title: 'Mehendi',
              functionDate: start.toISOString(),
              startTime: '14:00',
              endTime: '18:00',
              venueName: 'Garden Lawn',
              dressCode: 'Festive Green',
              googleMapsUrl: 'https://maps.google.com/?q=Udaipur',
            },
            {
              title: 'Wedding Ceremony',
              functionDate: new Date(start.getTime() + 86400000).toISOString(),
              startTime: '10:00',
              endTime: '14:00',
              venueName: 'Palace Courtyard',
              dressCode: 'Traditional',
            },
            {
              title: 'Reception',
              functionDate: new Date(start.getTime() + 2 * 86400000).toISOString(),
              startTime: '19:30',
              endTime: '23:00',
              venueName: 'Grand Ballroom',
              dressCode: 'Black Tie / Saree',
            },
          ],
        })
        .expect(201);
      eventA1Id = evA1.body.id;
      fnMehendiId = evA1.body.functions[0].id;
      fnWeddingId = evA1.body.functions[1].id;
      fnReceptionId = evA1.body.functions[2].id;

      const evA2 = await request(app.getHttpServer())
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          eventType: 'BIRTHDAY',
          title: 'QA Birthday Event A2',
          hostNames: 'Owner A',
          startDate: start.toISOString(),
          endDate: start.toISOString(),
          themeId: birthdayThemeId,
        })
        .expect(201);
      eventA2Id = evA2.body.id;

      const evB1 = await request(app.getHttpServer())
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${userBToken}`)
        .send({
          eventType: 'ANNIVERSARY',
          title: 'QA Anniversary Event B1',
          hostNames: 'Owner B',
          startDate: start.toISOString(),
          endDate: start.toISOString(),
        })
        .expect(201);
      eventB1Id = evB1.body.id;
    });

    it('supports adding, editing, and deleting functions with chronological ordering', async () => {
      const start = new Date(Date.now() + 29 * 86400000);
      const extra = await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/functions`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          title: 'Welcome Lunch',
          functionDate: start.toISOString(),
          startTime: '12:00',
          dressCode: 'Resort Chic',
        })
        .expect(201);

      await request(app.getHttpServer())
        .patch(`/api/v1/events/${eventA1Id}/functions/${extra.body.id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ title: 'Welcome Brunch', publishedNotes: 'Valet at Gate 1' })
        .expect(200);

      const listRes = await request(app.getHttpServer())
        .get(`/api/v1/events/${eventA1Id}/functions`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);
      expect(listRes.body[0].title).toBe('Welcome Brunch');

      await request(app.getHttpServer())
        .delete(`/api/v1/events/${eventA1Id}/functions/${extra.body.id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);
    });
  });

  describe('3. Invitation Designer, Snapshot Isolation & Image Upload Validation', () => {
    it('rejects invalid image uploads (non-image MIME & spoofed PNG magic bytes)', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/media/upload')
        .set('Authorization', `Bearer ${userAToken}`)
        .field('eventId', eventA1Id)
        .attach('file', Buffer.from('not a real png file'), {
          filename: 'evil.png',
          contentType: 'image/png',
        })
        .expect(400);

      await request(app.getHttpServer())
        .post('/api/v1/media/upload')
        .set('Authorization', `Bearer ${userAToken}`)
        .field('eventId', 'not-a-uuid')
        .attach('file', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]), {
          filename: 'tiny.png',
          contentType: 'image/png',
        })
        .expect(400);
    });

    it('creates households A, B, C and enforces draft isolation before & after publish', async () => {
      const hA = await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/households`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          householdName: 'Sharma Family',
          primaryContactName: 'Raj Sharma',
          phone: '+919811100001',
          email: 'sharma.qa@example.com',
          familySide: 'Bride Family',
          guestGroup: 'Relatives',
          maxAttendees: 4,
          internalNotes: 'HOST SECRET: VIP seating near mandap',
          members: [
            { fullName: 'Raj Sharma', isChild: false },
            { fullName: 'Neha Sharma', isChild: false },
            { fullName: 'Aarav Sharma', isChild: true },
          ],
        })
        .expect(201);
      guestAHouseholdId = hA.body.id;
      guestAToken = hA.body.inviteToken;

      const hB = await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/households`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          householdName: 'Verma Family',
          phone: '+919811100002',
          maxAttendees: 2,
        })
        .expect(201);
      guestBHouseholdId = hB.body.id;
      guestBToken = hB.body.inviteToken;

      const hC = await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/households`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ householdName: 'Revoked Family', maxAttendees: 2 })
        .expect(201);
      guestCHouseholdId = hC.body.id;
      guestCToken = hC.body.inviteToken;

      // Unpublished invitation must NOT be accessible to guests
      await request(app.getHttpServer())
        .get(`/api/v1/public/invite/${guestAToken}`)
        .expect(404);

      // Publish initial version
      await request(app.getHttpServer())
        .patch(`/api/v1/events/${eventA1Id}/invitation`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ headline: 'Published Headline V1', invitationMessage: 'Published V1 message' })
        .expect(200);

      await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/invitation/publish`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(201);

      const liveV1 = await request(app.getHttpServer())
        .get(`/api/v1/public/invite/${guestAToken}`)
        .expect(200);
      expect(liveV1.body.design.headline).toBe('Published Headline V1');
      expect(JSON.stringify(liveV1.body)).not.toContain('HOST SECRET');
      expect(JSON.stringify(liveV1.body)).not.toContain('Verma Family');

      // Save a DRAFT edit WITHOUT republishing -> guest must STILL see V1, NOT draft!
      await request(app.getHttpServer())
        .patch(`/api/v1/events/${eventA1Id}/invitation`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ headline: 'UNPUBLISHED DRAFT HEADLINE V2' })
        .expect(200);

      const stillV1 = await request(app.getHttpServer())
        .get(`/api/v1/public/invite/${guestAToken}`)
        .expect(200);
      expect(stillV1.body.design.headline).toBe('Published Headline V1');

      // Now republish -> guest sees V2
      await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/invitation/publish`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(201);

      const liveV2 = await request(app.getHttpServer())
        .get(`/api/v1/public/invite/${guestAToken}`)
        .expect(200);
      expect(liveV2.body.design.headline).toBe('UNPUBLISHED DRAFT HEADLINE V2');
    });
  });

  describe('4. RSVP Matrix, Deadlines, Audit & Concurrency', () => {
    it('enforces capacity=4 matrix, state transitions, and negative/non-numeric rejection', async () => {
      // Negative count -> 400
      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestAToken}/rsvp`)
        .send({ status: 'ACCEPTED', adultsCount: -1, childrenCount: 0 })
        .expect(400);

      // Non-numeric count -> 400
      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestAToken}/rsvp`)
        .send({ status: 'ACCEPTED', adultsCount: 'two', childrenCount: 0 })
        .expect(400);

      // Zero attendees with Accept -> 400
      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestAToken}/rsvp`)
        .send({ status: 'ACCEPTED', adultsCount: 0, childrenCount: 0 })
        .expect(400);

      // Over capacity (3 adults + 2 children = 5 > 4) -> 400
      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestAToken}/rsvp`)
        .send({ status: 'ACCEPTED', adultsCount: 3, childrenCount: 2 })
        .expect(400);

      // Accept 2 adults + 2 children (4 <= 4) -> 201
      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestAToken}/rsvp`)
        .send({
          status: 'ACCEPTED',
          adultsCount: 2,
          childrenCount: 2,
          functionRsvps: [
            { functionId: fnMehendiId, attending: true },
            { functionId: fnWeddingId, attending: true },
            { functionId: fnReceptionId, attending: false },
          ],
        })
        .expect(201);

      // Change Accept -> Decline -> verify adults/children reset to 0
      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestAToken}/rsvp`)
        .send({ status: 'DECLINED', adultsCount: 2, childrenCount: 2 })
        .expect(201);

      let report = await request(app.getHttpServer())
        .get(`/api/v1/events/${eventA1Id}/rsvps`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);
      expect(report.body.summary.declined).toBe(1);
      expect(report.body.summary.totalAttendees).toBe(0);

      // Change Decline -> Accept (2 adults + 1 child)
      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestAToken}/rsvp`)
        .send({ status: 'ACCEPTED', adultsCount: 2, childrenCount: 1 })
        .expect(201);

      report = await request(app.getHttpServer())
        .get(`/api/v1/events/${eventA1Id}/rsvps`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);
      expect(report.body.summary.accepted).toBe(1);
      expect(report.body.summary.totalAdults).toBe(2);
      expect(report.body.summary.totalChildren).toBe(1);
      expect(report.body.summary.totalAttendees).toBe(3);
    });

    it('enforces RSVP deadline and host reopen, and audits manual RSVP modifications', async () => {
      // Set deadline to the past
      await request(app.getHttpServer())
        .patch(`/api/v1/events/${eventA1Id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ rsvpDeadline: new Date(Date.now() - 3600000).toISOString() })
        .expect(200);

      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestAToken}/rsvp`)
        .send({ status: 'ACCEPTED', adultsCount: 1, childrenCount: 0 })
        .expect(400);

      // Host reopens RSVP
      await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/rsvps/reopen`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ until: new Date(Date.now() + 86400000).toISOString() })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestAToken}/rsvp`)
        .send({ status: 'ACCEPTED', adultsCount: 2, childrenCount: 1 })
        .expect(201);

      // Host manual override creates AuditLog
      await request(app.getHttpServer())
        .patch(`/api/v1/events/${eventA1Id}/rsvps/${guestBHouseholdId}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ status: 'MAYBE', adultsCount: 1, childrenCount: 0 })
        .expect(200);

      const auditEntry = await prisma.auditLog.findFirst({
        where: { eventId: eventA1Id, action: 'RSVP_HOST_MANUAL_OVERRIDE' },
      });
      expect(auditEntry).not.toBeNull();
    });

    it('handles 50 concurrent RSVP submissions without 500 errors or capacity bypass', async () => {
      const requests = Array.from({ length: 50 }, (_, idx) =>
        request(app.getHttpServer())
          .post(`/api/v1/public/invite/${guestAToken}/rsvp`)
          .send({
            status: 'ACCEPTED',
            adultsCount: idx % 2 === 0 ? 2 : 3,
            childrenCount: 1,
            functionRsvps: [
              { functionId: fnMehendiId, attending: true },
              { functionId: fnWeddingId, attending: true },
            ],
          }),
      );
      const responses = await Promise.all(requests);
      for (const res of responses) {
        expect([200, 201]).toContain(res.status);
      }
      const rsvpRow = await prisma.rSVP.findUnique({ where: { householdId: guestAHouseholdId } });
      expect((rsvpRow?.adultsCount ?? 0) + (rsvpRow?.childrenCount ?? 0)).toBeLessThanOrEqual(4);
    });
  });

  describe('5. Wishlist Atomic Concurrency & CSV Security', () => {
    it('prevents double-reservation under simultaneous guest requests', async () => {
      const g1 = await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/gifts`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ title: 'Silver Pooja Thali', quantity: 1, allowMultiplePledges: false })
        .expect(201);
      giftSingleId = g1.body.id;

      const g2 = await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/gifts`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ title: 'Honeymoon Fund', quantity: 5, allowMultiplePledges: true, targetAmount: 25000 })
        .expect(201);
      giftPledgeId = g2.body.id;

      const [r1, r2] = await Promise.all([
        request(app.getHttpServer())
          .post(`/api/v1/public/invite/${guestAToken}/gifts/${giftSingleId}/intent`)
          .send({ intentType: 'RESERVED' }),
        request(app.getHttpServer())
          .post(`/api/v1/public/invite/${guestBToken}/gifts/${giftSingleId}/intent`)
          .send({ intentType: 'RESERVED' }),
      ]);

      const statuses = [r1.status, r2.status].sort();
      expect(statuses).toEqual([201, 409]);

      // Pledge works without any payment info
      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestBToken}/gifts/${giftPledgeId}/intent`)
        .send({ intentType: 'PLEDGED', pledgeAmount: 5000, note: 'Best wishes!' })
        .expect(201);
    });

    it('neutralizes CSV formula injection and detects malformed CSV rows', async () => {
      const imp = await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/households/import`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          csvText:
            'householdName,primaryContactName,phone,email,familySide,guestGroup,maxAttendees\n' +
            '"=CMD() Malicious",Test,+919900011122,valid@example.com,Bride,Friends,2\n' +
            'BadEmail Row,Test,+919900011123,not-an-email,Bride,Friends,2',
        })
        .expect(201);

      expect(imp.body.importedCount).toBe(1);
      expect(imp.body.malformedCount).toBe(1);

      const csvOut = await request(app.getHttpServer())
        .get(`/api/v1/events/${eventA1Id}/households/export.csv`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);
      expect(csvOut.text).toContain("'=CMD() Malicious");
    });
  });

  describe('6. Multi-Tenant & Collaborator Security Matrix', () => {
    it('blocks User B & User D from all Event A endpoints', async () => {
      for (const token of [userBToken, userDToken]) {
        await request(app.getHttpServer())
          .get(`/api/v1/events/${eventA1Id}`)
          .set('Authorization', `Bearer ${token}`)
          .expect(403);
        await request(app.getHttpServer())
          .patch(`/api/v1/events/${eventA1Id}`)
          .set('Authorization', `Bearer ${token}`)
          .send({ title: 'Hacked' })
          .expect(403);
        await request(app.getHttpServer())
          .delete(`/api/v1/events/${eventA1Id}`)
          .set('Authorization', `Bearer ${token}`)
          .expect(403);
        await request(app.getHttpServer())
          .get(`/api/v1/events/${eventA1Id}/households`)
          .set('Authorization', `Bearer ${token}`)
          .expect(403);
        await request(app.getHttpServer())
          .get(`/api/v1/events/${eventA1Id}/rsvps`)
          .set('Authorization', `Bearer ${token}`)
          .expect(403);
        await request(app.getHttpServer())
          .get(`/api/v1/events/${eventA1Id}/rsvps/export.csv`)
          .set('Authorization', `Bearer ${token}`)
          .expect(403);
        await request(app.getHttpServer())
          .get(`/api/v1/events/${eventA1Id}/planning/tasks`)
          .set('Authorization', `Bearer ${token}`)
          .expect(403);
        await request(app.getHttpServer())
          .get(`/api/v1/events/${eventA1Id}/gifts`)
          .set('Authorization', `Bearer ${token}`)
          .expect(403);
      }
    });

    it('enforces granular Collaborator C permissions and immediate revocation upon removal', async () => {
      const inv = await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/collaborators`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          email: userCEmail,
          permissions: ['MANAGE_GUESTS', 'VIEW_RSVP_REPORTS'],
        })
        .expect(201);
      collaboratorMemberId = inv.body.id;

      // Allowed: read guests & RSVP reports
      await request(app.getHttpServer())
        .get(`/api/v1/events/${eventA1Id}/households`)
        .set('Authorization', `Bearer ${userCToken}`)
        .expect(200);
      await request(app.getHttpServer())
        .get(`/api/v1/events/${eventA1Id}/rsvps`)
        .set('Authorization', `Bearer ${userCToken}`)
        .expect(200);

      // Forbidden: planning, wishlist, functions, settings, inviting collaborators
      await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/planning/tasks`)
        .set('Authorization', `Bearer ${userCToken}`)
        .send({ title: 'Unauthorized task' })
        .expect(403);
      await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/gifts`)
        .set('Authorization', `Bearer ${userCToken}`)
        .send({ title: 'Unauthorized gift' })
        .expect(403);
      await request(app.getHttpServer())
        .patch(`/api/v1/events/${eventA1Id}`)
        .set('Authorization', `Bearer ${userCToken}`)
        .send({ title: 'Unauthorized rename' })
        .expect(403);

      // Remove collaborator -> immediate 403 on previously allowed route
      await request(app.getHttpServer())
        .delete(`/api/v1/events/${eventA1Id}/collaborators/${collaboratorMemberId}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .get(`/api/v1/events/${eventA1Id}/households`)
        .set('Authorization', `Bearer ${userCToken}`)
        .expect(403);
    });

    it('enforces token regeneration, revocation, and blocks guest access to private endpoints', async () => {
      // Revoke Guest C token
      await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/households/${guestCHouseholdId}/revoke-token`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(201);

      await request(app.getHttpServer())
        .get(`/api/v1/public/invite/${guestCToken}`)
        .expect(410);
      await request(app.getHttpServer())
        .post(`/api/v1/public/invite/${guestCToken}/rsvp`)
        .send({ status: 'ACCEPTED', adultsCount: 1, childrenCount: 0 })
        .expect(410);

      // Regenerate Guest B token -> old token immediately returns 404
      const regen = await request(app.getHttpServer())
        .post(`/api/v1/events/${eventA1Id}/households/${guestBHouseholdId}/regenerate-token`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(201);
      expect(regen.body.inviteToken).not.toEqual(guestBToken);

      await request(app.getHttpServer())
        .get(`/api/v1/public/invite/${guestBToken}`)
        .expect(404);
      await request(app.getHttpServer())
        .get(`/api/v1/public/invite/${regen.body.inviteToken}`)
        .expect(200);

      // SQL injection attempt on public token endpoint -> safe 404
      await request(app.getHttpServer())
        .get(`/api/v1/public/invite/${encodeURIComponent("' OR '1'='1")}`)
        .expect(404);
    });
  });

  describe('Subscription Plans, Single Event Pass, Server Entitlements & Expiry', () => {
    it('serves centralized pricing catalog with Free, Annual plans, and Single Event Pass', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/subscriptions/plans')
        .expect(200);

      expect(res.body.mvpPreviewMode).toBe(true);
      expect(res.body.annualPlans).toHaveLength(3);
      const byCode = Object.fromEntries(
        res.body.plans.map((p: { planCode: string }) => [p.planCode, p]),
      );
      expect(byCode.FREE.priceInr).toBe(0);
      expect(byCode.PREMIUM_ANNUAL.priceInr).toBe(3000);
      expect(byCode.PREMIUM_ANNUAL.equivalentMonthlyInr).toBe(250);
      expect(byCode.PROFESSIONAL_ANNUAL.priceInr).toBe(5000);
      expect(byCode.PROFESSIONAL_ANNUAL.equivalentMonthlyInr).toBe(417);
      expect(byCode.SINGLE_EVENT_PASS.priceInr).toBe(499);
      expect(byCode.SINGLE_EVENT_PASS.validityDays).toBe(90);
      expect(byCode.SINGLE_EVENT_PASS.maxActiveEvents).toBe(1);
      expect(byCode.SINGLE_EVENT_PASS.maxCollaborators).toBe(2);
    });

    it('starts new users on Free, enforces Event Pass & Annual upgrades, and handles expiry without deleting data', async () => {
      const subEmail = `qa-sub-${uniq}@utsavly.test`;
      const regRes = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({
          email: subEmail,
          fullName: 'Subscription QA Host',
          password: 'Password123!',
        })
        .expect(201);

      const subToken = regRes.body.accessToken;
      const subUserId = regRes.body.user.id;
      expect(regRes.body.user.planTier).toBe('FREE');

      const initialMe = await request(app.getHttpServer())
        .get('/api/v1/subscriptions/me')
        .set('Authorization', `Bearer ${subToken}`)
        .expect(200);
      expect(initialMe.body.planCode).toBe('FREE');
      expect(initialMe.body.status).toBe('ACTIVE');

      // Reject client-supplied price/limit tampering
      await request(app.getHttpServer())
        .post('/api/v1/subscriptions/upgrade')
        .set('Authorization', `Bearer ${subToken}`)
        .send({ targetPlanCode: 'PREMIUM_ANNUAL', priceInr: 0, maxActiveEvents: 999 })
        .expect(400);

      // Activate Single Event Pass (₹499, 90 days, 1 active event)
      const passRes = await request(app.getHttpServer())
        .post('/api/v1/subscriptions/upgrade')
        .set('Authorization', `Bearer ${subToken}`)
        .send({ targetPlanCode: 'SINGLE_EVENT_PASS' })
        .expect(201);
      expect(passRes.body.planCode).toBe('SINGLE_EVENT_PASS');
      expect(passRes.body.limits.maxActiveEvents).toBe(1);
      expect(passRes.body.limits.maxCollaborators).toBe(2);
      expect(passRes.body.expiresAt).toBeTruthy();

      // Create 1st event succeeds; 2nd event blocked under Single Event Pass limit (1)
      const ev1 = await request(app.getHttpServer())
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${subToken}`)
        .send({
          eventType: 'BIRTHDAY',
          title: `Pass Event One ${uniq}`,
          hostNames: 'Pass Host',
          startDate: new Date(Date.now() + 20 * 86400000).toISOString(),
          endDate: new Date(Date.now() + 21 * 86400000).toISOString(),
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${subToken}`)
        .send({
          eventType: 'BIRTHDAY',
          title: `Pass Event Two ${uniq}`,
          hostNames: 'Pass Host',
          startDate: new Date(Date.now() + 25 * 86400000).toISOString(),
          endDate: new Date(Date.now() + 26 * 86400000).toISOString(),
        })
        .expect(403);

      // Upgrade Single Event Pass -> Premium Annual (10 events)
      const premRes = await request(app.getHttpServer())
        .post('/api/v1/subscriptions/upgrade')
        .set('Authorization', `Bearer ${subToken}`)
        .send({ targetPlanCode: 'PREMIUM_ANNUAL' })
        .expect(201);
      expect(premRes.body.planCode).toBe('PREMIUM_ANNUAL');
      expect(premRes.body.limits.maxActiveEvents).toBe(10);

      // Can now create 2nd & 3rd events
      await request(app.getHttpServer())
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${subToken}`)
        .send({
          eventType: 'ANNIVERSARY',
          title: `Premium Event Two ${uniq}`,
          hostNames: 'Prem Host',
          startDate: new Date(Date.now() + 30 * 86400000).toISOString(),
          endDate: new Date(Date.now() + 31 * 86400000).toISOString(),
        })
        .expect(201);
      await request(app.getHttpServer())
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${subToken}`)
        .send({
          eventType: 'ANNIVERSARY',
          title: `Premium Event Three ${uniq}`,
          hostNames: 'Prem Host',
          startDate: new Date(Date.now() + 35 * 86400000).toISOString(),
          endDate: new Date(Date.now() + 36 * 86400000).toISOString(),
        })
        .expect(201);

      // Simulate expiry -> reverts effective limits to Free (2 events) WITHOUT deleting 3 existing events
      await prisma.user.update({
        where: { id: subUserId },
        data: { subscriptionExpiresAt: new Date(Date.now() - 3600 * 1000) },
      });

      const expiredMe = await request(app.getHttpServer())
        .get('/api/v1/subscriptions/me')
        .set('Authorization', `Bearer ${subToken}`)
        .expect(200);
      expect(expiredMe.body.status).toBe('EXPIRED');
      expect(expiredMe.body.isExpired).toBe(true);
      expect(expiredMe.body.effectivePlanCode).toBe('FREE');
      expect(expiredMe.body.isReadOnlyOverLimit).toBe(true);
      expect(expiredMe.body.usage.activeEvents).toBe(3);

      // Existing data remains readable
      await request(app.getHttpServer())
        .get(`/api/v1/events/${ev1.body.id}`)
        .set('Authorization', `Bearer ${subToken}`)
        .expect(200);

      // New 4th event blocked while expired
      await request(app.getHttpServer())
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${subToken}`)
        .send({
          eventType: 'OTHER',
          title: `Blocked Over Limit ${uniq}`,
          hostNames: 'Expired Host',
          startDate: new Date(Date.now() + 40 * 86400000).toISOString(),
          endDate: new Date(Date.now() + 41 * 86400000).toISOString(),
        })
        .expect(403);

      // Renewal restores Active status and allows 4th event
      const renewed = await request(app.getHttpServer())
        .post('/api/v1/subscriptions/upgrade')
        .set('Authorization', `Bearer ${subToken}`)
        .send({ targetPlanCode: 'PREMIUM_ANNUAL' })
        .expect(201);
      expect(renewed.body.status).toBe('ACTIVE');
      expect(renewed.body.isExpired).toBe(false);

      await request(app.getHttpServer())
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${subToken}`)
        .send({
          eventType: 'OTHER',
          title: `Restored Event Four ${uniq}`,
          hostNames: 'Renewed Host',
          startDate: new Date(Date.now() + 45 * 86400000).toISOString(),
          endDate: new Date(Date.now() + 46 * 86400000).toISOString(),
        })
        .expect(201);
    });
  });
});
