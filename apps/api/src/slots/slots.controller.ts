import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ListSlotsDto } from './dto/list-slots.dto';
import { SlotsService } from './slots.service';

@ApiTags('slots')
@Controller('slots')
export class SlotsController {
  constructor(private readonly slotsService: SlotsService) {}

  @Get()
  @ApiOperation({ summary: 'Browse tutor slots with pagination and filters' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'skill', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: ['open', 'booked', 'canceled'] })
  @ApiOkResponse({ description: 'Paginated tutor slots' })
  list(@Query() query: ListSlotsDto) {
    return this.slotsService.list(query);
  }
}
