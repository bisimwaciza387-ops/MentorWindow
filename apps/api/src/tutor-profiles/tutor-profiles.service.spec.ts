import { ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import { TutorProfilesService } from './tutor-profiles.service';

describe('TutorProfilesService', () => {
  let service: TutorProfilesService;
  let profiles: { exists: jest.Mock; create: jest.Mock; findById: jest.Mock };

  beforeEach(() => {
    profiles = { exists: jest.fn(), create: jest.fn(), findById: jest.fn() };
    service = new TutorProfilesService(profiles as never);
  });

  it('adds an open slot to the owner’s profile', async () => {
    const userId = new Types.ObjectId().toString();
    const profileId = new Types.ObjectId().toString();
    const slots: unknown[] = [];
    const profile = { userId: new Types.ObjectId(userId), slots, save: jest.fn().mockResolvedValue(undefined) };
    profiles.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(profile) });

    const slot = await service.addSlot(profileId, userId, { startAt: '2027-02-01T09:00:00.000Z' });

    expect(slot).toMatchObject({ startAt: new Date('2027-02-01T09:00:00.000Z'), status: 'open' });
    expect(slot.slotId).toEqual(expect.any(String));
    expect(slots).toContain(slot);
    expect(profile.save).toHaveBeenCalledTimes(1);
  });

  it('rejects a tutor adding a slot to another tutor’s profile', async () => {
    const ownerId = new Types.ObjectId().toString();
    const otherTutorId = new Types.ObjectId().toString();
    profiles.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ userId: new Types.ObjectId(ownerId), slots: [], save: jest.fn() }),
    });

    await expect(service.addSlot(
      new Types.ObjectId().toString(),
      otherTutorId,
      { startAt: '2027-02-01T09:00:00.000Z' },
    )).rejects.toBeInstanceOf(ForbiddenException);
  });
});
