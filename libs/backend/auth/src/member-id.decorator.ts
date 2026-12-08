import { createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { getAuthRequest } from './auth-request';

export const MemberId = createParamDecorator((_: unknown, context: ExecutionContext) =>
  getAuthRequest(context).memberId,
);
