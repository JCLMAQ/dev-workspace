import { Reflector } from '@nestjs/core';

export const AllowApiKey = Reflector.createDecorator<boolean>();
