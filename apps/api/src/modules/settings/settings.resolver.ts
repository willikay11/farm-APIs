import { Args, Mutation, Query, Resolver, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { FarmSettings } from './settings.model';
import { GqlAuthGuard } from '../auth/gql-jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { Role } from '@farm/shared';

@Resolver()
@UseGuards(GqlAuthGuard, RolesGuard)
export class SettingsResolver {
  constructor(private readonly settingsService: SettingsService) {}

  @Query(() => FarmSettings)
  async getFarmSettings() {
    return this.settingsService.get();
  }

  @Roles(Role.OWNER, Role.CO_OWNER)
  @Mutation(() => FarmSettings)
  async updateFarmSettings(
    @Args('advanceCapPercent', { type: () => Int }) advanceCapPercent: number,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return this.settingsService.updateAdvanceCapPercent(
      advanceCapPercent,
      currentUser.userId,
    );
  }
}
