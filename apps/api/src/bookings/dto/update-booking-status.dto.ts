import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class UpdateBookingStatusDto {
  @ApiProperty({ enum: ['completed', 'canceled'] })
  @IsIn(['completed', 'canceled'])
  status!: 'completed' | 'canceled';
}
