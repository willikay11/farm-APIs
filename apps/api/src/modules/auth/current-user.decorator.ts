import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

/**
 * The authenticated user, set by JwtStrategy.validate(). Works for both
 * REST controllers and GraphQL resolvers guarded by a JWT auth guard.
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, context: ExecutionContext) => {
    const gqlReq = GqlExecutionContext.create(context).getContext()?.req;
    const req = gqlReq ?? context.switchToHttp().getRequest();
    return req.user;
  },
);
