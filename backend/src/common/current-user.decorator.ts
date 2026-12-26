import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/** The id of the signed-in user, which SessionGuard puts on the request. */
export const CurrentUserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string =>
    context.switchToHttp().getRequest<{ user: { id: string } }>().user.id,
);
