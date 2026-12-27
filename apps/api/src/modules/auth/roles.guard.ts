import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Role } from '@farm/shared';
import { ROLES_KEY } from './roles.decorator';

/**
 * Runs after a JWT auth guard (GqlAuthGuard / JwtAuthGuard) has already
 * set `request.user`. With no @Roles() on the handler, everyone
 * authenticated is let through.
 */
@Injectable()
export class RolesGuard {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) return true;

    const gqlReq = GqlExecutionContext.create(context).getContext()?.req;
    const req = gqlReq ?? context.switchToHttp().getRequest();
    const role: Role | undefined = req?.user?.role;

    if (!role || !requiredRoles.includes(role)) {
      throw new ForbiddenException(
        `This action needs one of: ${requiredRoles.join(', ')}`,
      );
    }

    return true;
  }
}
