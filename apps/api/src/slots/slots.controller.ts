import { Controller, Get, Query } from '@nestjs/common';
import { ListSlotsDto } from './dto/list-slots.dto';
import { SlotsService } from './slots.service';

@Controller('slots')
export class SlotsController {
  constructor(private readonly slotsService: SlotsService) {}

  @Get()
  list(@Query() query: ListSlotsDto) {
    return this.slotsService.list(query);
  }
}
