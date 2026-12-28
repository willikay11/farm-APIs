import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Role } from '@farm/shared';
import { GqlAuthGuard } from '../auth/gql-jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { KtdaService } from './ktda.service';
import {
  KtdaDelivery,
  KtdaGapDay,
  RecordKtdaDelivery,
  CorrectKtdaDelivery,
} from './ktda.model';

@Resolver()
@UseGuards(GqlAuthGuard, RolesGuard)
export class KtdaResolver {
  constructor(private readonly ktdaService: KtdaService) {}

  @Query(() => [KtdaGapDay])
  async getKtdaGapReport(
    @Args('startDate') startDate: string,
    @Args('endDate') endDate: string,
  ) {
    return this.ktdaService.getGapReport(startDate, endDate);
  }

  @Roles(Role.OWNER, Role.CO_OWNER, Role.MANAGER)
  @Mutation(() => KtdaDelivery)
  async recordKtdaDelivery(
    @Args('delivery') delivery: RecordKtdaDelivery,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return this.ktdaService.record(delivery, currentUser.userId);
  }

  @Roles(Role.OWNER, Role.CO_OWNER)
  @Mutation(() => KtdaDelivery)
  async correctKtdaDelivery(
    @Args('delivery') delivery: CorrectKtdaDelivery,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return this.ktdaService.correct(delivery, currentUser.userId);
  }
}
