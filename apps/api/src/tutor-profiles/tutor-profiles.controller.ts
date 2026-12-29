import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtPayload } from '../auth/jwt.strategy';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { AddSlotDto } from './dto/add-slot.dto';
import { CreateTutorProfileDto } from './dto/create-tutor-profile.dto';
import { TutorProfilesService } from './tutor-profiles.service';

@ApiTags('tutor-profiles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('tutor')
@Controller('tutor-profiles')
export class TutorProfilesController {
  constructor(private readonly profiles: TutorProfilesService) {}

  @Post()
  @ApiOperation({ summary: 'Create the authenticated tutor’s profile' })
  @ApiCreatedResponse({ description: 'Tutor profile created' })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateTutorProfileDto) {
    return this.profiles.create(user.sub, dto);
  }

  @Post(':id/slots')
  @ApiOperation({ summary: 'Add an open slot to the authenticated tutor’s profile' })
  @ApiCreatedResponse({ description: 'Slot added to the tutor profile' })
  addSlot(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: AddSlotDto,
  ) {
    return this.profiles.addSlot(id, user.sub, dto);
  }
}
