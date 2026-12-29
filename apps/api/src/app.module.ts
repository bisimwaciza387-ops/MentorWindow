import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { Booking, BookingSchema } from './bookings/booking.schema';
import { HealthController } from './health/health.controller';
import { SlotsModule } from './slots/slots.module';
import { TutorProfile, TutorProfileSchema } from './tutor-profiles/tutor-profile.schema';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI') ?? 'mongodb://localhost:27017/mentorwindow',
      }),
    }),
    MongooseModule.forFeature([
      { name: TutorProfile.name, schema: TutorProfileSchema },
      { name: Booking.name, schema: BookingSchema },
    ]),
    AuthModule,
    SlotsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
