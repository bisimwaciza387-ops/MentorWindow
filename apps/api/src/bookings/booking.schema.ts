import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, HydratedDocument } from 'mongoose';

export type BookingDocument = HydratedDocument<Booking>;

@Schema({ timestamps: true, collection: 'bookings' })
export class Booking {
  @Prop({ required: true, type: Types.ObjectId, ref: 'TutorProfile' })
  tutorProfileId!: Types.ObjectId;

  @Prop({ required: true, trim: true })
  slotId!: string;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  learnerId!: Types.ObjectId;

  @Prop({ required: true, enum: ['booked', 'completed', 'canceled'], default: 'booked' })
  status!: 'booked' | 'completed' | 'canceled';

  @Prop({ trim: true, maxlength: 1000, default: '' })
  notes!: string;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);
