import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, trim: true, minlength: 2, maxlength: 100 })
  name!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ })
  email!: string;

  @Prop({ required: true, select: false, minlength: 60 })
  passwordHash!: string;

  @Prop({ required: true, enum: ['learner', 'tutor'] })
  role!: 'learner' | 'tutor';
}

export const UserSchema = SchemaFactory.createForClass(User);
