import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, HydratedDocument } from 'mongoose';

export type TutorProfileDocument = HydratedDocument<TutorProfile>;

@Schema({ _id: false })
export class TutorSlot {
  @Prop({ required: true, type: String })
  slotId!: string;

  @Prop({ required: true, type: Date })
  startAt!: Date;

  @Prop({ required: true, enum: ['open', 'booked', 'canceled'], default: 'open' })
  status!: 'open' | 'booked' | 'canceled';
}

export const TutorSlotSchema = SchemaFactory.createForClass(TutorSlot);

@Schema({ timestamps: true, collection: 'tutor_profiles' })
export class TutorProfile {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User', unique: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, trim: true, minlength: 2, maxlength: 100 })
  skill!: string;

  @Prop({ required: true, trim: true, maxlength: 2000 })
  bio!: string;

  @Prop({ type: [TutorSlotSchema], default: [] })
  slots!: TutorSlot[];
}

export const TutorProfileSchema = SchemaFactory.createForClass(TutorProfile);
