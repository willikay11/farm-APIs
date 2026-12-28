import { Args, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { GqlAuthGuard } from '../auth/gql-jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import {
  DashboardGroupBy,
  ExpenseTotals,
  PayoutTotals,
  PickingTotals,
} from './dashboard.model';

@Resolver()
@UseGuards(GqlAuthGuard, RolesGuard)
export class DashboardResolver {
  constructor(private readonly dashboardService: DashboardService) {}

  @Query(() => PickingTotals)
  async getPickingTotals(
    @Args('startDate') startDate: string,
    @Args('endDate') endDate: string,
    @Args('groupBy', { type: () => DashboardGroupBy, nullable: true })
    groupBy?: DashboardGroupBy,
  ) {
    return this.dashboardService.getPickingTotals(startDate, endDate, groupBy);
  }

  @Query(() => PayoutTotals)
  async getPayoutTotals(
    @Args('startDate') startDate: string,
    @Args('endDate') endDate: string,
    @Args('groupBy', { type: () => DashboardGroupBy, nullable: true })
    groupBy?: DashboardGroupBy,
  ) {
    return this.dashboardService.getPayoutTotals(startDate, endDate, groupBy);
  }

  @Query(() => ExpenseTotals)
  async getExpenseTotals(
    @Args('startDate') startDate: string,
    @Args('endDate') endDate: string,
    @Args('groupBy', { type: () => DashboardGroupBy, nullable: true })
    groupBy?: DashboardGroupBy,
  ) {
    return this.dashboardService.getExpenseTotals(startDate, endDate, groupBy);
  }
}
