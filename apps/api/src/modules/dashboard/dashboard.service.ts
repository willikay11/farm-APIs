import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import * as dayjs from 'dayjs';
import { Op } from 'sequelize';
import { Transaction } from '../transaction/entities/transaction.entity';
import { Block } from '../block/entities/block.entity';
import { StaffMember } from '../staff/entities/staff.entity';
import { Expense } from '../expense/entities/expense.entity';
import { DashboardGroupBy } from './dashboard.model';
import { ADVANCE_PAYMENT } from '../advance/advance.service';

const LEAF_PAYMENT = 'LEAF_PAYMENT';
// Both are money paid to a worker, not a general business expense — see
// checkout() (LEAF_PAYMENT) and AdvanceService.approve() (ADVANCE_PAYMENT).
const PAYOUT_EXPENSE_TYPES = [LEAF_PAYMENT, ADVANCE_PAYMENT];

function formatPeriod(date: Date | string, groupBy: DashboardGroupBy): string {
  switch (groupBy) {
    case DashboardGroupBy.WEEK:
      return dayjs(date).startOf('week').format('YYYY-MM-DD');
    case DashboardGroupBy.MONTH:
      return dayjs(date).format('YYYY-MM');
    case DashboardGroupBy.DAY:
    default:
      return dayjs(date).format('YYYY-MM-DD');
  }
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Transaction)
    private readonly transactionRepository: typeof Transaction,

    @InjectModel(Expense)
    private readonly expenseRepository: typeof Expense,
  ) {}

  async getPickingTotals(
    startDate: string,
    endDate: string,
    groupBy: DashboardGroupBy = DashboardGroupBy.DAY,
  ) {
    const transactions = await this.transactionRepository.findAll({
      where: {
        date: {
          [Op.between]: [new Date(startDate), new Date(endDate)],
        },
      },
      include: [Block, StaffMember],
    });

    const byPeriod = new Map<string, number>();
    const byBlock = new Map<string, { blockName: string; kgTenths: number }>();
    const byStaffMember = new Map<
      string,
      { staffMemberName: string; kgTenths: number }
    >();
    let totalKgTenths = 0;

    for (const transaction of transactions) {
      totalKgTenths += transaction.amount;

      const period = formatPeriod(transaction.date, groupBy);
      byPeriod.set(period, (byPeriod.get(period) ?? 0) + transaction.amount);

      const block = byBlock.get(transaction.blockId) ?? {
        blockName: transaction.block?.name ?? 'Unknown',
        kgTenths: 0,
      };
      block.kgTenths += transaction.amount;
      byBlock.set(transaction.blockId, block);

      const staff = byStaffMember.get(transaction.staffMemberId) ?? {
        staffMemberName: transaction.staffMember?.name ?? 'Unknown',
        kgTenths: 0,
      };
      staff.kgTenths += transaction.amount;
      byStaffMember.set(transaction.staffMemberId, staff);
    }

    return {
      totalKg: totalKgTenths / 10,
      byPeriod: [...byPeriod.entries()]
        .map(([period, kgTenths]) => ({ period, kg: kgTenths / 10 }))
        .sort((a, b) => a.period.localeCompare(b.period)),
      byBlock: [...byBlock.entries()].map(([blockId, b]) => ({
        blockId,
        blockName: b.blockName,
        kg: b.kgTenths / 10,
      })),
      byStaffMember: [...byStaffMember.entries()].map(([staffMemberId, s]) => ({
        staffMemberId,
        staffMemberName: s.staffMemberName,
        kg: s.kgTenths / 10,
      })),
    };
  }

  async getPayoutTotals(
    startDate: string,
    endDate: string,
    groupBy: DashboardGroupBy = DashboardGroupBy.DAY,
  ) {
    const payouts = await this.expenseRepository.findAll({
      where: {
        type: PAYOUT_EXPENSE_TYPES,
        date: {
          [Op.between]: [new Date(startDate), new Date(endDate)],
        },
      },
      include: [StaffMember],
    });

    const byPeriod = new Map<string, number>();
    const byStaffMember = new Map<
      string,
      { staffMemberName: string; amount: number }
    >();
    let totalAmount = 0;

    for (const payout of payouts) {
      totalAmount += payout.amount;

      const period = formatPeriod(payout.date, groupBy);
      byPeriod.set(period, (byPeriod.get(period) ?? 0) + payout.amount);

      if (payout.staffMemberId) {
        const staff = byStaffMember.get(payout.staffMemberId) ?? {
          staffMemberName: payout.staffMember?.name ?? 'Unknown',
          amount: 0,
        };
        staff.amount += payout.amount;
        byStaffMember.set(payout.staffMemberId, staff);
      }
    }

    return {
      totalAmount,
      byPeriod: [...byPeriod.entries()]
        .map(([period, amount]) => ({ period, amount }))
        .sort((a, b) => a.period.localeCompare(b.period)),
      byStaffMember: [...byStaffMember.entries()].map(
        ([staffMemberId, s]) => ({
          staffMemberId,
          staffMemberName: s.staffMemberName,
          amount: s.amount,
        }),
      ),
    };
  }

  async getExpenseTotals(
    startDate: string,
    endDate: string,
    groupBy: DashboardGroupBy = DashboardGroupBy.DAY,
  ) {
    const expenses = await this.expenseRepository.findAll({
      where: {
        type: { [Op.notIn]: PAYOUT_EXPENSE_TYPES },
        date: {
          [Op.between]: [new Date(startDate), new Date(endDate)],
        },
      },
    });

    const byPeriod = new Map<string, number>();
    const byCategory = new Map<string, number>();
    let totalAmount = 0;

    for (const expense of expenses) {
      totalAmount += expense.amount;

      const period = formatPeriod(expense.date, groupBy);
      byPeriod.set(period, (byPeriod.get(period) ?? 0) + expense.amount);

      byCategory.set(
        expense.type,
        (byCategory.get(expense.type) ?? 0) + expense.amount,
      );
    }

    return {
      totalAmount,
      byPeriod: [...byPeriod.entries()]
        .map(([period, amount]) => ({ period, amount }))
        .sort((a, b) => a.period.localeCompare(b.period)),
      byCategory: [...byCategory.entries()].map(([category, amount]) => ({
        category,
        amount,
      })),
    };
  }
}
