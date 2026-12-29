import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListSlotsDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @ApiPropertyOptional({ example: 'Web development' })
  @IsOptional()
  @IsString()
  skill?: string;

  @ApiPropertyOptional({ enum: ['open', 'booked', 'canceled'] })
  @IsOptional()
  @IsIn(['open', 'booked', 'canceled'])
  status?: 'open' | 'booked' | 'canceled';
}
