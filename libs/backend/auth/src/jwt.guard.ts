import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getAuthRequest } from './auth-request';

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext) {
    const req = getAuthRequest(context);
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException();
    try {
      const { sub } = await this.jwt.verifyAsync<{ sub: number }>(token);
      if (!Number.isSafeInteger(sub) || sub < 1) throw new UnauthorizedException();
      req.memberId = sub;
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
