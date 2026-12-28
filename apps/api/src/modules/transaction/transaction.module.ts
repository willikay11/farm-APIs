import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { TransactionResolver } from './transaction.resolver';
import { Transaction } from './entities/transaction.entity';
import { TransactionService } from './transaction.service';
import { TransactionStatus } from './entities/transactionStatus.entity';
import { Expense } from '../expense/entities/expense.entity';
import { StaffMember } from '../staff/entities/staff.entity';
import { AuthModule } from '../auth/auth.module';
import { Block } from '../block/entities/block.entity';
import { Advance } from '../advance/entities/advance.entity';

@Module({
  imports: [
    SequelizeModule.forFeature([
      Transaction,
      TransactionStatus,
      Expense,
      StaffMember,
      Block,
      Advance,
    ]),
    AuthModule,
  ],
  providers: [TransactionService, TransactionResolver],
})
export class TransactionModule {}
