import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TutorProfile, TutorProfileSchema } from '../tutor-profiles/tutor-profile.schema';
import { SlotsController } from './slots.controller';
import { SlotsService } from './slots.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: TutorProfile.name, schema: TutorProfileSchema }])],
  controllers: [SlotsController],
  providers: [SlotsService],
})
export class SlotsModule {}
