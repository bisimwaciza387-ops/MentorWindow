import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtPayload } from '../auth/jwt.strategy';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';

@ApiTags('bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  @Roles('learner')
  @ApiOperation({ summary: 'Book an open tutor slot' })
  @ApiCreatedResponse({ description: 'Booking created' })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateBookingDto) {
    return this.bookings.create(user.sub, dto);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List bookings created by the authenticated user' })
  @ApiOkResponse({ description: 'Current user bookings' })
  mine(@CurrentUser() user: JwtPayload) {
    return this.bookings.mine(user.sub);
  }

  @Get('tutor')
  @Roles('tutor')
  @ApiOperation({ summary: 'List bookings for the authenticated tutor’s profiles' })
  @ApiOkResponse({ description: 'Tutor bookings with learner and slot context' })
  tutorMine(@CurrentUser() user: JwtPayload) {
    return this.bookings.tutorMine(user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a booking as its learner or tutor' })
  @ApiOkResponse({ description: 'Booking details' })
  getOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.bookings.getOne(id, user);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Cancel or complete a booked session' })
  @ApiOkResponse({ description: 'Booking status updated' })
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return this.bookings.updateStatus(id, user, dto);
  }

  @Delete(':id')
  @Roles('learner')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete your own booking' })
  @ApiNoContentResponse({ description: 'Booking deleted' })
  async remove(@Param('id') id: string, @CurrentUser() user: JwtPayload): Promise<void> {
    await this.bookings.remove(id, user.sub);
  }
}
