import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../auth/gql-jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { Role } from '@farm/shared';
import { InviteUser, User } from './user.model';
import { UserService } from './user.service';

@Resolver()
@UseGuards(GqlAuthGuard, RolesGuard)
export class UserResolver {
  constructor(private userService: UserService) {}

  @Roles(Role.OWNER, Role.CO_OWNER)
  @Mutation(() => User)
  async inviteUser(
    @Args('user') user: InviteUser,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return await this.userService.invite(user, currentUser.userId);
  }
}
