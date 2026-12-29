import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import { BookingsService } from './bookings.service';

const profileId = new Types.ObjectId().toString();
const learnerA = new Types.ObjectId().toString();
const learnerB = new Types.ObjectId().toString();
const tutorId = new Types.ObjectId().toString();
const bookingId = new Types.ObjectId().toString();

describe('BookingsService', () => {
  let service: BookingsService;
  let bookings: { create: jest.Mock; find: jest.Mock; findById: jest.Mock };
  let profiles: { find: jest.Mock; findOneAndUpdate: jest.Mock; exists: jest.Mock; findById: jest.Mock; updateOne: jest.Mock };

  beforeEach(() => {
    bookings = { create: jest.fn(), find: jest.fn(), findById: jest.fn() };
    profiles = {
      find: jest.fn(),
      findOneAndUpdate: jest.fn(),
      exists: jest.fn(),
      findById: jest.fn(),
      updateOne: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue({ modifiedCount: 1 }) }),
    };
    service = new BookingsService(bookings as never, profiles as never);
  });

  it('books an open slot and creates a booking', async () => {
    profiles.findOneAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue({ _id: new Types.ObjectId(profileId) }) });
    bookings.create.mockResolvedValue({ _id: bookingId, status: 'booked' });

    const result = await service.create(learnerA, { tutorProfileId: profileId, slotId: 'slot-open' });

    expect(profiles.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: profileId, slots: { $elemMatch: { slotId: 'slot-open', status: 'open' } } },
      { $set: { 'slots.$.status': 'booked' } },
      { new: true },
    );
    expect(bookings.create).toHaveBeenCalledWith(expect.objectContaining({ learnerId: learnerA, status: 'booked' }));
    expect(result).toEqual({ _id: bookingId, status: 'booked' });
  });

  it.each(['booked', 'canceled'])('rejects a %s slot with ConflictException', async () => {
    profiles.findOneAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });
    profiles.exists.mockResolvedValue({ _id: profileId });

    await expect(service.create(learnerA, { tutorProfileId: profileId, slotId: 'slot-closed' }))
      .rejects.toBeInstanceOf(ConflictException);
  });

  it('denies a non-owner learner reading another learner’s booking', async () => {
    mockBooking({ learnerId: new Types.ObjectId(learnerA), status: 'booked' });
    profiles.findById.mockReturnValue({
      select: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({ userId: new Types.ObjectId(tutorId) }),
      }),
    });
    await expect(service.getOne(bookingId, { sub: learnerB, email: 'b@example.test', role: 'learner' }))
      .rejects.toBeInstanceOf(ForbiddenException);
  });

  it('denies a non-owner learner updating another learner’s booking', async () => {
    mockBooking({ learnerId: new Types.ObjectId(learnerA), status: 'booked' });
    await expect(service.updateStatus(
      bookingId,
      { sub: learnerB, email: 'b@example.test', role: 'learner' },
      { status: 'canceled' },
    )).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('denies a non-owner learner deleting another learner’s booking', async () => {
    mockBooking({ learnerId: new Types.ObjectId(learnerA), status: 'booked' });
    await expect(service.remove(bookingId, learnerB)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lets a tutor complete a booking for their own slot', async () => {
    const booking = mockBooking({ learnerId: new Types.ObjectId(learnerA), status: 'booked' });
    profiles.findById.mockReturnValue({
      select: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue({ userId: new Types.ObjectId(tutorId) }) }),
    });

    const result = await service.updateStatus(
      bookingId,
      { sub: tutorId, email: 'tutor@example.test', role: 'tutor' },
      { status: 'completed' },
    );

    expect(booking.save).toHaveBeenCalledTimes(1);
    expect(result.status).toBe('completed');
  });

  it('lists bookings scoped strictly to profiles owned by the authenticated tutor', async () => {
    const ownProfileId = new Types.ObjectId();
    const otherProfileId = new Types.ObjectId();
    const learner = { _id: new Types.ObjectId(learnerA), name: 'Sample learner', email: 'learner@example.test' };
    const booking = {
      _id: new Types.ObjectId(bookingId),
      tutorProfileId: ownProfileId,
      learnerId: learner,
      slotId: 'slot-owned',
      status: 'booked',
    };
    profiles.find = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([
            {
              _id: ownProfileId,
              skill: 'Web development',
              slots: [{ slotId: 'slot-owned', startAt: new Date('2027-02-01T09:00:00Z'), status: 'booked' }],
            },
          ]),
        }),
      }),
    });
    bookings.find = jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([booking]) }),
        }),
      }),
    });

    const result = await service.tutorMine(tutorId);

    expect(profiles.find).toHaveBeenCalledWith({ userId: tutorId });
    expect(bookings.find).toHaveBeenCalledWith({ tutorProfileId: { $in: [ownProfileId] } });
    expect(bookings.find).not.toHaveBeenCalledWith({ tutorProfileId: { $in: [otherProfileId] } });
    expect(result).toEqual([
      expect.objectContaining({
        learner: { id: learnerA, name: 'Sample learner', email: 'learner@example.test' },
        tutorProfile: { id: ownProfileId.toString(), skill: 'Web development' },
        slot: expect.objectContaining({ slotId: 'slot-owned', status: 'booked' }),
      }),
    ]);
  });

  function mockBooking(overrides: { learnerId: Types.ObjectId; status: string }) {
    const booking = {
      _id: new Types.ObjectId(bookingId),
      learnerId: overrides.learnerId,
      tutorProfileId: new Types.ObjectId(profileId),
      slotId: 'slot-open',
      status: overrides.status,
      save: jest.fn().mockResolvedValue(undefined),
      deleteOne: jest.fn().mockResolvedValue(undefined),
    };
    bookings.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(booking) });
    return booking;
  }
});
