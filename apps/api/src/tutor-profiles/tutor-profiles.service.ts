import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model, Types } from 'mongoose';
import { CreateTutorProfileDto } from './dto/create-tutor-profile.dto';
import { AddSlotDto } from './dto/add-slot.dto';
import { TutorProfile } from './tutor-profile.schema';

@Injectable()
export class TutorProfilesService {
  constructor(@InjectModel(TutorProfile.name) private readonly profiles: Model<TutorProfile>) {}

  async create(userId: string, dto: CreateTutorProfileDto) {
    if (!Types.ObjectId.isValid(userId)) throw new ForbiddenException();
    if (await this.profiles.exists({ userId })) {
      throw new ConflictException('Tutor profile already exists');
    }
    try {
      return await this.profiles.create({ userId, skill: dto.skill, bio: dto.bio, slots: [] });
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new ConflictException('Tutor profile already exists');
      throw error;
    }
  }

  async addSlot(profileId: string, userId: string, dto: AddSlotDto) {
    if (!Types.ObjectId.isValid(profileId)) throw new NotFoundException('Tutor profile not found');
    const profile = await this.profiles.findById(profileId).exec();
    if (!profile) throw new NotFoundException('Tutor profile not found');
    if (profile.userId.toString() !== userId) {
      throw new ForbiddenException('You can only add slots to your own tutor profile');
    }

    const slot = { slotId: randomUUID(), startAt: new Date(dto.startAt), status: 'open' as const };
    profile.slots.push(slot);
    await profile.save();
    return slot;
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code: unknown }).code === 11000;
}
