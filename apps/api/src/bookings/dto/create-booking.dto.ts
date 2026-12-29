import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({ example: '66b2c4f39b6b1c6f0f123456' })
  @IsMongoId()
  tutorProfileId!: string;

  @ApiProperty({ example: 'slot-uuid' })
  @IsString()
  @MaxLength(100)
  slotId!: string;

  @ApiPropertyOptional({ example: 'I would like to focus on React basics.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
