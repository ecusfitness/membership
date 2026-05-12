import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { AuthService } from './auth.service';

class TokenRequestDto {
  @ApiProperty()
  @IsString()
  @MinLength(10)
  apiKey!: string;
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('token')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Exchange API key for JWT' })
  token(@Body() body: TokenRequestDto) {
    return this.auth.issueTokenFromApiKey(body.apiKey);
  }
}
