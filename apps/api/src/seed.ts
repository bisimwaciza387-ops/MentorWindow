import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { AppModule } from './app.module';
import { TutorProfile } from './tutor-profiles/tutor-profile.schema';
import { User } from './users/user.schema';

async function seed(): Promise<void> {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI to the intended development database before seeding');
  if (!process.env.JWT_SECRET) throw new Error('Set JWT_SECRET before starting the Nest application context');

  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const users = app.get<Model<User>>(getModelToken(User.name));
    const profiles = app.get<Model<TutorProfile>>(getModelToken(TutorProfile.name));
    const now = Date.now();
    const tutorPasswordHash = await bcrypt.hash('MentorWindowSeedTutor2027!', 12);
    const learnerPasswordHash = await bcrypt.hash('MentorWindowSeedLearner2027!', 12);

    const tutor = await users.findOneAndUpdate(
      { email: 'tutor.seed@mentorwindow.test' },
      {
        $set: { name: 'Sample Tutor', role: 'tutor' },
        $setOnInsert: { passwordHash: tutorPasswordHash },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    ).exec();
    await users.findOneAndUpdate(
      { email: 'learner.seed@mentorwindow.test' },
      {
        $set: { name: 'Sample Learner', role: 'learner' },
        $setOnInsert: { passwordHash: learnerPasswordHash },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    ).exec();

    await profiles.findOneAndUpdate(
      { userId: tutor._id },
      {
        $set: {
          skill: 'Web development',
          bio: 'A sample tutor profile for local development and API exploration.',
        },
        $setOnInsert: {
          slots: [
            { slotId: 'seed-web-slot-01', startAt: new Date(now + 24 * 60 * 60 * 1000), status: 'open' },
            { slotId: 'seed-web-slot-02', startAt: new Date(now + 2 * 24 * 60 * 60 * 1000), status: 'open' },
          ],
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    ).exec();

    console.log('Seeded synthetic tutor, learner, tutor profile, and two open slots.');
    console.log('Seed accounts: tutor.seed@mentorwindow.test and learner.seed@mentorwindow.test');
  } finally {
    await app.close();
  }
}

void seed().catch((error: unknown) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
