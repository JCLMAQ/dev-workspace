import { AllowApiKey } from './allow-api-key.decorator';
import { ApiKeysService } from './api-keys.service';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Public } from './public.decorator';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '@workspace/backend-database';
import { getAuthRequest } from './auth-request';

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
    private readonly apiKeys: ApiKeysService,
  ) {}

  async canActivate(context: ExecutionContext) {
    if (this.reflector.getAllAndOverride(Public, [context.getHandler(), context.getClass()])) {
      return true;
    }
    const req = getAuthRequest(context);
    const key = req.headers['x-api-key'];
    if (key !== undefined) {
      if (typeof key !== 'string' || req.headers.authorization ||
        !this.reflector.getAllAndOverride(AllowApiKey, [context.getHandler(), context.getClass()])) {
        throw new UnauthorizedException();
      }
      const identity = await this.apiKeys.authenticate(key);
      if (!identity) throw new UnauthorizedException();
      req.userId = identity.userId;
      req.memberId = identity.memberId;
      return true;
    }
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException();
    const payload = await this.jwt.verifyAsync<{ sub: unknown; tokenUse: unknown; version?: number }>(token)
      .catch(() => { throw new UnauthorizedException(); });
    if (payload.tokenUse !== 'access' || typeof payload.sub !== 'string' || !payload.sub) {
      throw new UnauthorizedException();
    }

    const version = payload.version ?? 0;
    if (!Number.isSafeInteger(version) || version < 0) throw new UnauthorizedException();
    const user = await this.prisma.db.orm.public.User
      .where({ id: payload.sub, deletedAt: null, isSuspended: null, authVersion: version })
      .select('id')
      .include('projectMember', (member) => member.select('id'))
      .first();
    if (!user?.projectMember) throw new UnauthorizedException();

    req.authVersion = version;
    req.userId = user.id;
    req.memberId = user.projectMember.id;
    return true;
  }
}
