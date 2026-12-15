import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { getAuthRequest } from './auth-request';

@Injectable()
export class UsersAdminGuard implements CanActivate {
  private readonly adminIds = new Set(
    (process.env.USER_ADMIN_USER_IDS ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
  );

  canActivate(context: ExecutionContext): boolean {
    const { userId } = getAuthRequest(context);
    return userId !== undefined && this.adminIds.has(userId);
  }
}
