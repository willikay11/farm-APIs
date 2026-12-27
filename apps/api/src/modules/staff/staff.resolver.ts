import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  CreatePayout,
  CreateStaffMember,
  EditStaffMember,
  Payout,
  StaffMember,
} from './staff.model';
import { StaffService } from './staff.service';
import { GqlAuthGuard } from '../auth/gql-jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { Role } from '@farm/shared';
import { UseGuards } from '@nestjs/common';

@Resolver()
@UseGuards(GqlAuthGuard, RolesGuard)
export class StaffResolver {
  constructor(private staffMemberService: StaffService) {}

  @Query(() => StaffMember)
  async staffMember(@Args('id', { type: () => String }) id: string) {
    return await this.staffMemberService.findById(id);
  }

  @Mutation(() => StaffMember)
  async createMember(
    @Args('createStaffMember') newMember: CreateStaffMember,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return await this.staffMemberService.create(newMember, currentUser.userId);
  }

  @Roles(Role.OWNER, Role.CO_OWNER)
  @Mutation(() => StaffMember)
  async editMember(
    @Args('id', { type: () => String }) id: string,
    @Args('member') member: EditStaffMember,
    @Args('reason') reason: string,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return await this.staffMemberService.edit(
      id,
      member,
      currentUser.userId,
      reason,
    );
  }

  @Roles(Role.OWNER, Role.CO_OWNER)
  @Mutation(() => Payout)
  async editPayout(
    @Args('id', { type: () => String }) id: string,
    @Args('payout') payout: CreatePayout,
    @Args('reason') reason: string,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return await this.staffMemberService.editPayout(
      id,
      payout,
      currentUser.userId,
      reason,
    );
  }

  @Query(() => [StaffMember])
  async getStaffMembers() {
    return await this.staffMemberService.findAll();
  }

  @Roles(Role.OWNER, Role.CO_OWNER)
  @Mutation(() => StaffMember, { name: 'deactivateStaffMember' })
  async deactivate(@Args('id', { type: () => String }) id: string) {
    return await this.staffMemberService.deactivate(id);
  }
}
