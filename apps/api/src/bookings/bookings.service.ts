import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { JwtPayload } from '../auth/jwt.strategy';
import { TutorProfile } from '../tutor-profiles/tutor-profile.schema';
import { Booking } from './booking.schema';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';

@Injectable()
export class BookingsService {
  constructor(
    @InjectModel(Booking.name) private readonly bookings: Model<Booking>,
    @InjectModel(TutorProfile.name) private readonly profiles: Model<TutorProfile>,
  ) {}

  async create(learnerId: string, dto: CreateBookingDto) {
    const profile = await this.profiles.findOneAndUpdate(
      {
        _id: dto.tutorProfileId,
        slots: { $elemMatch: { slotId: dto.slotId, status: 'open' } },
      },
      { $set: { 'slots.$.status': 'booked' } },
      { new: true },
    ).exec();

    if (!profile) {
      const exists = await this.profiles.exists({ _id: dto.tutorProfileId, 'slots.slotId': dto.slotId });
      if (!exists) throw new NotFoundException('Tutor slot not found');
      throw new ConflictException('This slot is already booked or canceled');
    }

    try {
      return await this.bookings.create({
        tutorProfileId: profile._id,
        slotId: dto.slotId,
        learnerId,
        notes: dto.notes ?? '',
        status: 'booked',
      });
    } catch (error) {
      await this.profiles.updateOne(
        { _id: profile._id, 'slots.slotId': dto.slotId, 'slots.status': 'booked' },
        { $set: { 'slots.$.status': 'open' } },
      ).exec();
      throw error;
    }
  }

  mine(userId: string) {
    return this.bookings.find({ learnerId: userId }).sort({ createdAt: -1 }).exec();
  }

  async tutorMine(tutorId: string) {
    const profiles = await this.profiles
      .find({ userId: tutorId })
      .select('_id skill slots')
      .lean()
      .exec();
    if (profiles.length === 0) return [];

    const profilesById = new Map(profiles.map((profile) => [String(profile._id), profile]));
    const bookings = await this.bookings
      .find({ tutorProfileId: { $in: profiles.map((profile) => profile._id) } })
      .sort({ createdAt: -1 })
      .populate('learnerId', 'name email')
      .lean()
      .exec();

    return bookings.map((booking) => {
      const profile = profilesById.get(String(booking.tutorProfileId));
      const slot = profile?.slots.find((item) => item.slotId === booking.slotId) ?? null;
      const learner = booking.learnerId as unknown as {
        _id?: Types.ObjectId;
        name?: string;
        email?: string;
      };
      const learnerId = learner?._id ? learner._id.toString() : String(booking.learnerId);

      return {
        ...booking,
        learnerId,
        learner: learner?._id
          ? { id: learnerId, name: learner.name ?? '', email: learner.email ?? '' }
          : null,
        tutorProfile: profile ? { id: String(profile._id), skill: profile.skill } : null,
        slot,
      };
    });
  }

  async getOne(id: string, actor: JwtPayload) {
    const booking = await this.findBooking(id);
    const profile = await this.profiles.findById(booking.tutorProfileId).select('userId').exec();
    const isLearner = booking.learnerId.toString() === actor.sub;
    const isTutor = profile?.userId?.toString() === actor.sub;
    if (!isLearner && !isTutor) throw new ForbiddenException('You do not have access to this booking');
    return booking;
  }

  async updateStatus(id: string, actor: JwtPayload, dto: UpdateBookingStatusDto) {
    const booking = await this.findBooking(id);
    if (actor.role === 'learner') {
      if (booking.learnerId.toString() !== actor.sub || dto.status !== 'canceled') {
        throw new ForbiddenException('Learners can only cancel their own bookings');
      }
    } else {
      const profile = await this.profiles.findById(booking.tutorProfileId).select('userId').exec();
      if (!profile || profile.userId.toString() !== actor.sub) {
        throw new ForbiddenException('Tutors can only update bookings for their own slots');
      }
    }
    if (booking.status !== 'booked') throw new ConflictException('Only booked sessions can change status');

    booking.status = dto.status;
    await booking.save();
    if (dto.status === 'canceled') {
      await this.profiles.updateOne(
        { _id: booking.tutorProfileId, 'slots.slotId': booking.slotId },
        { $set: { 'slots.$.status': 'canceled' } },
      ).exec();
    }
    return booking;
  }

  async remove(id: string, userId: string) {
    const booking = await this.findBooking(id);
    if (booking.learnerId.toString() !== userId) {
      throw new ForbiddenException('You can only delete your own bookings');
    }
    await booking.deleteOne();
    if (booking.status === 'booked') {
      await this.profiles.updateOne(
        { _id: booking.tutorProfileId, 'slots.slotId': booking.slotId, 'slots.status': 'booked' },
        { $set: { 'slots.$.status': 'open' } },
      ).exec();
    }
    return { deleted: true };
  }

  private async findBooking(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Booking not found');
    const booking = await this.bookings.findById(id).exec();
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }
}
