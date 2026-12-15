import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { getAuthRequest } from './auth-request';

@Injectable()
export class UsersAdminGuard implements CanActivate {
  private readonly adminIds = new Set(
    (process.env.USER_ADMIN_MEMBER_IDS ?? '').split(',').map((id) => id.trim()),
  );

  canActivate(context: ExecutionContext): boolean {
    const { memberId } = getAuthRequest(context);
    return memberId !== undefined && this.adminIds.has(String(memberId));
  }
}
