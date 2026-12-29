import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

export class AddSlotDto {
  @ApiProperty({ example: '2027-02-01T09:00:00.000Z' })
  @IsDateString()
  startAt!: string;
}
