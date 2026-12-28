import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Transaction } from '../transaction/entities/transaction.entity';
import { Expense } from '../expense/entities/expense.entity';
import { DashboardService } from './dashboard.service';
import { DashboardResolver } from './dashboard.resolver';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [SequelizeModule.forFeature([Transaction, Expense]), AuthModule],
  providers: [DashboardService, DashboardResolver],
})
export class DashboardModule {}
