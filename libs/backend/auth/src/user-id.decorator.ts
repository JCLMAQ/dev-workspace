import { createParamDecorator, UnauthorizedException } from '@nestjs/common';
import { getAuthRequest } from './auth-request';

export const UserId = createParamDecorator((_, context) => {
  const { userId } = getAuthRequest(context);
  if (!userId) throw new UnauthorizedException();
  return userId;
});

export const AuthVersion = createParamDecorator((_, context) => {
  const { authVersion } = getAuthRequest(context);
  if (authVersion === undefined) throw new UnauthorizedException();
  return authVersion;
});
