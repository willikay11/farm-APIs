import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AdvanceService } from './advance.service';
import { Advance, AdvanceCapInfo, RequestAdvance } from './advance.model';
import { AdvanceStatusEnum } from './enum';
import { GqlAuthGuard } from '../auth/gql-jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { Role } from '@farm/shared';

@Resolver()
@UseGuards(GqlAuthGuard, RolesGuard)
export class AdvanceResolver {
  constructor(private readonly advanceService: AdvanceService) {}

  @Query(() => AdvanceCapInfo)
  async getAdvanceCapInfo(@Args('staffMemberId') staffMemberId: string) {
    return this.advanceService.getCapInfo(staffMemberId);
  }

  @Query(() => [Advance])
  async getAdvances(
    @Args('staffMemberId', { nullable: true }) staffMemberId?: string,
    @Args('status', { type: () => AdvanceStatusEnum, nullable: true })
    status?: AdvanceStatusEnum,
  ) {
    return this.advanceService.findAll(staffMemberId, status);
  }

  @Roles(Role.OWNER, Role.CO_OWNER, Role.MANAGER)
  @Mutation(() => Advance)
  async requestAdvance(
    @Args('advance') advance: RequestAdvance,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return this.advanceService.request(advance, currentUser.userId);
  }

  @Roles(Role.OWNER, Role.CO_OWNER)
  @Mutation(() => Advance)
  async approveAdvance(
    @Args('id') id: string,
    @Args('payoutMethod') payoutMethod: string,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return this.advanceService.approve(id, payoutMethod, currentUser.userId);
  }

  @Roles(Role.OWNER, Role.CO_OWNER)
  @Mutation(() => Advance)
  async rejectAdvance(
    @Args('id') id: string,
    @Args('reason') reason: string,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return this.advanceService.reject(id, reason, currentUser.userId);
  }
}
