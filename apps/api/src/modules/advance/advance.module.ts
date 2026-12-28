import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Advance } from './entities/advance.entity';
import { StaffMember } from '../staff/entities/staff.entity';
import { Transaction } from '../transaction/entities/transaction.entity';
import { Expense } from '../expense/entities/expense.entity';
import { AdvanceService } from './advance.service';
import { AdvanceResolver } from './advance.resolver';
import { AuthModule } from '../auth/auth.module';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    SequelizeModule.forFeature([Advance, StaffMember, Transaction, Expense]),
    AuthModule,
    SettingsModule,
  ],
  providers: [AdvanceService, AdvanceResolver],
})
export class AdvanceModule {}
