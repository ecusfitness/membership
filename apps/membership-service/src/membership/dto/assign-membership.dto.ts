import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsUUID } from 'class-validator';

export class AssignMembershipDto {
  @IsUUID('4')
  memberId!: string;

  @IsUUID('4')
  planId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startAt?: string;
}
