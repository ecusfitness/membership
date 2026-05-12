import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AccessWindowDto {
  @ApiProperty({ minimum: 0, maximum: 6 })
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek!: number;

  @ApiProperty({ example: '06:00' })
  @IsString()
  startTime!: string;

  @ApiProperty({ example: '22:00' })
  @IsString()
  endTime!: string;
}

export class CreatePlanDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiProperty({ enum: ['monthly', 'annual', 'custom'] })
  @IsIn(['monthly', 'annual', 'custom'])
  durationType!: 'monthly' | 'annual' | 'custom';

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  durationDays?: number;

  @ApiPropertyOptional({ description: 'null = unlimited' })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxVisits?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  minAge?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  maxAge?: number | null;

  @ApiPropertyOptional({ type: [AccessWindowDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AccessWindowDto)
  accessWindows?: AccessWindowDto[];
}
