import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateTutorProfileDto {
  @ApiProperty({ example: 'Web development' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  skill!: string;

  @ApiProperty({ example: 'I can help learners build practical web projects.' })
  @IsString()
  @MaxLength(2000)
  bio!: string;
}
