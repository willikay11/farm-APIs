import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { TransactionService } from './transaction.service';
import {
  CheckoutTransactions,
  CreateTransaction,
  GroupedTransaction,
  Progress,
  StaffProgress,
  Transaction,
} from './transaction.model';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../auth/gql-jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { Role } from '@farm/shared';
import { TransactionStatusEnum } from './enum';

@Resolver()
@UseGuards(GqlAuthGuard, RolesGuard)
export class TransactionResolver {
  constructor(private transactionService: TransactionService) {}

  @Query(() => Transaction)
  async getTransaction(@Args('id') id: string) {
    return await this.transactionService.findById(id);
  }

  @Mutation(() => Transaction)
  async createTransaction(@Args('transaction') transaction: CreateTransaction) {
    return await this.transactionService.create(transaction);
  }

  @Mutation(() => [Transaction])
  async createTransactions(
    @Args({ name: 'transactions', type: () => [CreateTransaction] })
    transactions: CreateTransaction[],
  ) {
    return await this.transactionService.createMultiple(transactions);
  }

  @Mutation(() => Transaction)
  async editTransaction(
    @Args('id') id: string,
    @Args('transaction') transaction: CreateTransaction,
    @Args('reason') reason: string,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return await this.transactionService.edit(
      id,
      transaction,
      currentUser.userId,
      reason,
    );
  }

  @Query(() => [Transaction])
  async getTransactions(
    @Args('status', { type: () => String, nullable: true })
    status?: TransactionStatusEnum,
  ) {
    return await this.transactionService.findAll(status);
  }

  @Query(() => [GroupedTransaction])
  async getGroupedTransactions(
    @Args('status', { type: () => String, nullable: true })
    status?: TransactionStatusEnum,
  ) {
    return await this.transactionService.getGroupedTransactions(status);
  }

  @Roles(Role.OWNER, Role.CO_OWNER)
  @Mutation(() => String)
  async checkout(@Args('transactions') transactions: CheckoutTransactions) {
    return await this.transactionService.checkout(transactions);
  }

  @Query(() => [Transaction])
  async getPendingTransactions() {
    return await this.transactionService.getPendingTransactions();
  }

  @Query(() => StaffProgress)
  async calculateStaffProgress(
    @Args('id') id: number,
    @Args('startDate') startDate: string,
    @Args('endDate') endDate: string,
  ) {
    return await this.transactionService.calculateStaffProgress(
      id,
      startDate,
      endDate,
    );
  }

  @Query(() => [Progress])
  async calculateProgress(
    @Args('startDate') startDate: string,
    @Args('endDate') endDate: string,
  ) {
    return await this.transactionService.calculateProgress(startDate, endDate);
  }
}
