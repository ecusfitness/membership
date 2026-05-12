import { DynamicModule, Global, Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JwtStrategy } from './jwt.strategy';

export const JWT_SECRET = 'JWT_SECRET';

@Global()
@Module({})
export class SharedAuthModule {
  static register(secret: string): DynamicModule {
    return {
      module: SharedAuthModule,
      imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
      providers: [
        { provide: JWT_SECRET, useValue: secret },
        JwtStrategy,
        JwtAuthGuard,
      ],
      exports: [PassportModule, JwtAuthGuard, JWT_SECRET],
    };
  }
}
