import { ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { INestApplication } from '@nestjs/common';
import { Connection } from 'mongoose';
import request = require('supertest');
import { AllExceptionsFilter } from '../src/common/all-exceptions.filter';

describe('Bookings flow (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    const testUri = process.env.MONGODB_TEST_URI;
    if (!testUri) {
      throw new Error('Set MONGODB_TEST_URI to a dedicated test database URI ending in _test or _e2e');
    }
    const isolatedUri = createIsolatedTestUri(testUri);
    process.env.MONGODB_URI = isolatedUri;
    process.env.JWT_SECRET = process.env.JWT_TEST_SECRET ?? 'mentorwindow-e2e-only-signing-key';

    const { AppModule } = await import('../src/app.module');
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.useGlobalFilters(new AllExceptionsFilter());
    connection = moduleFixture.get<Connection>(getConnectionToken());
    await app.init();
  });

  afterAll(async () => {
    if (connection?.readyState === 1) await connection.dropDatabase();
    if (app) await app.close();
  });

  it('registers tutors and learners, books a slot, enforces ownership, and cancels', async () => {
    const nonce = `${Date.now()}-${process.pid}`;
    const tutor = await register(`tutor-${nonce}@example.test`, 'tutor');
    const profileResponse = await request(app.getHttpServer())
      .post('/tutor-profiles')
      .set('Authorization', `Bearer ${tutor.token}`)
      .send({ skill: 'Web development', bio: 'Practical project tutoring.' })
      .expect(201);
    const profileId: string = profileResponse.body._id;

    await request(app.getHttpServer())
      .post(`/tutor-profiles/${profileId}/slots`)
      .set('Authorization', `Bearer ${tutor.token}`)
      .send({ startAt: '2027-02-01T09:00:00.000Z' })
      .expect(201);

    const learnerA = await register(`learner-a-${nonce}@example.test`, 'learner');
    const learnerB = await register(`learner-b-${nonce}@example.test`, 'learner');

    const slots = await request(app.getHttpServer())
      .get('/slots')
      .query({ page: 1, limit: 1, skill: 'web development', status: 'open' })
      .expect(200);
    expect(slots.body.items).toHaveLength(1);
    expect(slots.body.total).toBe(1);
    const slotId: string = slots.body.items[0].slotId;

    const bookingResponse = await request(app.getHttpServer())
      .post('/bookings')
      .set('Authorization', `Bearer ${learnerA.token}`)
      .send({ tutorProfileId: profileId, slotId, notes: 'Focus on practical skills.' })
      .expect(201);
    const bookingId: string = bookingResponse.body._id;

    await request(app.getHttpServer())
      .get(`/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${learnerB.token}`)
      .expect(403);

    const canceled = await request(app.getHttpServer())
      .patch(`/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${learnerA.token}`)
      .send({ status: 'canceled' })
      .expect(200);
    expect(canceled.body.status).toBe('canceled');
  });

  async function register(email: string, role: 'learner' | 'tutor'): Promise<{ token: string }> {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: role === 'tutor' ? 'Seed Tutor' : 'Seed Learner', email, password: 'e2e-password-123', role })
      .expect(201);
    return { token: response.body.accessToken as string };
  }
});

function createIsolatedTestUri(rawUri: string): string {
  const uri = new URL(rawUri);
  const databaseName = decodeURIComponent(uri.pathname.replace(/^\//, ''));
  if (!/(?:^|[_-])(test|e2e)(?:$|[_-])/i.test(databaseName)) {
    throw new Error('MONGODB_TEST_URI database name must include _test or _e2e');
  }
  uri.pathname = `/${databaseName}_${process.pid}_e2e`;
  return uri.toString();
}
