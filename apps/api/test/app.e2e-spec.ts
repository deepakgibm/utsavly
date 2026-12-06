import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Utsavly Mandatory End-to-End API Scenarios', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let userAToken = '';
  let userBToken = '';
  let weddingEventId = '';
  let birthdayEventId = '';
  let householdId = '';
  let householdToken = '';
  let otherHouseholdToken = '';
  let giftId = '';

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

  it('1. User registration and login', async () => {
    const suffix = Date.now();
    const resA = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `hosta-${suffix}@utsavly.test`,
        fullName: 'Host A',
        password: 'Password123!',
      })
      .expect(201);
    expect(resA.body.accessToken).toBeDefined();
    userAToken = resA.body.accessToken;

    const loginA = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: `hosta-${suffix}@utsavly.test`,
        password: 'Password123!',
      })
      .expect(200);
    expect(loginA.body.accessToken).toBeDefined();

    const resB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `hostb-${suffix}@utsavly.test`,
        fullName: 'Host B',
        password: 'Password123!',
      })
      .expect(201);
    userBToken = resB.body.accessToken;
  });

  it('2 & 4. User creates multiple events including wedding with five functions', async () => {
    const start = new Date(Date.now() + 30 * 86400000);
    const weddingRes = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        eventType: 'WEDDING',
        title: 'Vikram & Aditi Wedding',
        hostNames: 'Mehta & Joshi Families',
        honoreePrimaryName: 'Vikram',
        honoreeSecondaryName: 'Aditi',
        startDate: start.toISOString(),
        endDate: new Date(start.getTime() + 3 * 86400000).toISOString(),
        city: 'Udaipur',
        primaryVenueName: 'Lakeview Courtyard',
        functions: [
          { title: 'Haldi', functionDate: start.toISOString(), startTime: '10:00' },
          { title: 'Mehendi', functionDate: start.toISOString(), startTime: '15:00' },
          { title: 'Sangeet', functionDate: start.toISOString(), startTime: '19:30' },
          { title: 'Wedding', functionDate: new Date(start.getTime() + 86400000).toISOString(), startTime: '10:00' },
          { title: 'Reception', functionDate: new Date(start.getTime() + 2 * 86400000).toISOString(), startTime: '19:00' },
        ],
      })
      .expect(201);

    weddingEventId = weddingRes.body.id;
    expect(weddingRes.body.functions).toHaveLength(5);

    const bdayRes = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        eventType: 'BIRTHDAY',
        title: 'Riya 30th Birthday',
        hostNames: 'Host A',
        startDate: start.toISOString(),
        endDate: start.toISOString(),
      })
      .expect(201);
    birthdayEventId = bdayRes.body.id;
    expect(birthdayEventId).not.toEqual(weddingEventId);
  });

  it('3. User B cannot access User A event or guest data', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/events/${weddingEventId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/v1/events/${weddingEventId}/households`)
      .set('Authorization', `Bearer ${userBToken}`)
      .expect(403);
  });

  it('5. Host publishes an invitation', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/v1/events/${weddingEventId}/invitation/publish`)
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(201);
    expect(res.body.isPublished).toBe(true);
  });

  it('6 & 7. Host adds households and system generates unique household tokens', async () => {
    const hh1 = await request(app.getHttpServer())
      .post(`/api/v1/events/${weddingEventId}/households`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        householdName: 'Sharma Family',
        phone: '+919900112233',
        email: 'sharma@example.com',
        maxAttendees: 3,
        guestGroup: 'Relatives',
      })
      .expect(201);
    householdId = hh1.body.id;
    householdToken = hh1.body.inviteToken;
    expect(householdToken).toBeDefined();

    const hh2 = await request(app.getHttpServer())
      .post(`/api/v1/events/${weddingEventId}/households`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        householdName: 'Patel Family',
        phone: '+919900445566',
        maxAttendees: 2,
      })
      .expect(201);
    otherHouseholdToken = hh2.body.inviteToken;
    expect(otherHouseholdToken).not.toEqual(householdToken);
  });

  it('8 & 12. Guest opens invitation without login and cannot see other households', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/public/invite/${householdToken}`)
      .expect(200);
    expect(res.body.household.householdName).toBe('Sharma Family');
    expect(res.body.functions).toHaveLength(5);
    expect(JSON.stringify(res.body)).not.toContain('Patel Family');
    expect(JSON.stringify(res.body)).not.toContain('+919900445566');
  });

  it('9, 10 & 11. Guest submits RSVP for 2 adults + 1 child, host sees totals, capacity > 3 rejected', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/public/invite/${householdToken}/rsvp`)
      .send({
        status: 'ACCEPTED',
        adultsCount: 3,
        childrenCount: 1,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/public/invite/${householdToken}/rsvp`)
      .send({
        status: 'ACCEPTED',
        adultsCount: 2,
        childrenCount: 1,
        attendeeNames: ['Raj', 'Neha', 'Aarav'],
      })
      .expect(201);

    const rsvpReport = await request(app.getHttpServer())
      .get(`/api/v1/events/${weddingEventId}/rsvps`)
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);
    expect(rsvpReport.body.summary.accepted).toBe(1);
    expect(rsvpReport.body.summary.totalAdults).toBe(2);
    expect(rsvpReport.body.summary.totalChildren).toBe(1);
    expect(rsvpReport.body.summary.totalAttendees).toBe(3);
  });

  it('13 & 14. Host creates private planning tasks and guest API never exposes them', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/events/${weddingEventId}/planning/tasks`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Secret Caterer Negotiation',
        privateNotes: 'Max budget INR 3L',
      })
      .expect(201);

    const guestView = await request(app.getHttpServer())
      .get(`/api/v1/public/invite/${householdToken}`)
      .expect(200);
    expect(JSON.stringify(guestView.body)).not.toContain('Secret Caterer Negotiation');
    expect(JSON.stringify(guestView.body)).not.toContain('Max budget INR 3L');
  });

  it('15 & 16. Host publishes wishlist and guest reserves a gift atomically', async () => {
    const giftRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${weddingEventId}/gifts`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        title: 'Espresso Machine',
        category: 'Home & Kitchen',
        targetAmount: 18000,
        quantity: 1,
        allowMultiplePledges: false,
      })
      .expect(201);
    giftId = giftRes.body.id;

    await request(app.getHttpServer())
      .post(`/api/v1/public/invite/${householdToken}/gifts/${giftId}/intent`)
      .send({ intentType: 'RESERVED' })
      .expect(201);

    // Second household cannot reserve an already reserved single gift
    await request(app.getHttpServer())
      .post(`/api/v1/public/invite/${otherHouseholdToken}/gifts/${giftId}/intent`)
      .send({ intentType: 'RESERVED' })
      .expect(409);
  });

  it('17. Host exports RSVP data as CSV', async () => {
    const csvRes = await request(app.getHttpServer())
      .get(`/api/v1/events/${weddingEventId}/rsvps/export.csv`)
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);
    expect(csvRes.text).toContain('Sharma Family');
    expect(csvRes.text).toContain('ACCEPTED');
  });

  it('18. Host revokes household invitation token and guest access is blocked', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/events/${weddingEventId}/households/${householdId}/revoke-token`)
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .get(`/api/v1/public/invite/${householdToken}`)
      .expect(410);
  });
});
