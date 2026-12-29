import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { SlotsController } from '../slots/slots.controller';
import { SlotsService } from '../slots/slots.service';
import { TutorProfile, TutorProfileSchema } from './tutor-profile.schema';
import { TutorProfilesController } from './tutor-profiles.controller';
import { TutorProfilesService } from './tutor-profiles.service';

@Module({
  imports: [AuthModule, MongooseModule.forFeature([{ name: TutorProfile.name, schema: TutorProfileSchema }])],
  controllers: [TutorProfilesController, SlotsController],
  providers: [TutorProfilesService, SlotsService],
})
export class TutorProfilesModule {}
