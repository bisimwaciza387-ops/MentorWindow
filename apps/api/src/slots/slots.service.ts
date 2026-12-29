import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TutorProfile } from '../tutor-profiles/tutor-profile.schema';
import { ListSlotsDto } from './dto/list-slots.dto';

@Injectable()
export class SlotsService {
  constructor(@InjectModel(TutorProfile.name) private readonly profiles: Model<TutorProfile>) {}

  async list(query: ListSlotsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const profileMatch = query.skill
      ? { skill: { $regex: escapeRegExp(query.skill.trim()), $options: 'i' } }
      : {};
    const slotMatch = query.status ? { 'slots.status': query.status } : {};
    const [result] = await this.profiles.aggregate([
      { $match: profileMatch },
      { $unwind: '$slots' },
      ...(query.status ? [{ $match: slotMatch }] : []),
      {
        $facet: {
          items: [
            { $sort: { 'slots.startAt': 1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            { $project: { _id: 0, tutorProfileId: '$_id', skill: 1, slotId: '$slots.slotId', startAt: '$slots.startAt', status: '$slots.status' } },
          ],
          count: [{ $count: 'total' }],
        },
      },
    ]).exec();
    const total = result?.count[0]?.total ?? 0;
    return { items: result?.items ?? [], page, limit, total, totalPages: Math.ceil(total / limit) };
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
