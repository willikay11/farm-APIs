import { BadRequestException, Injectable } from '@nestjs/common';
import * as dayjs from 'dayjs';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from './entities/transaction.entity';
import { CheckoutTransactions, CreateTransaction } from './transaction.model';
import { Sequelize } from 'sequelize-typescript';
import { Op } from 'sequelize';
import { TransactionStatus } from './entities/transactionStatus.entity';
import { TransactionStatusEnum } from './enum';
import { Block } from '../block/entities/block.entity';
import { StaffMember } from '../staff/entities/staff.entity';
import { Expense } from '../expense/entities/expense.entity';
import { Payout } from '../staff/entities/payout.entity';
import { Target } from '../target/entities/target.entity';
import { calculatePluckingPay } from '@farm/shared';
import { correctRecord } from '../../core/correct-record';
import { Advance } from '../advance/entities/advance.entity';
import { AdvanceStatusEnum } from '../advance/enum';

@Injectable()
export class TransactionService {
  constructor(
    private readonly sequelize: Sequelize,

    @InjectModel(Transaction)
    private readonly transactionRepository: typeof Transaction,

    @InjectModel(TransactionStatus)
    private readonly transactionStatusRepository: typeof TransactionStatus,

    @InjectModel(Expense)
    private readonly expenseRepository: typeof Expense,

    @InjectModel(StaffMember)
    private readonly staffMemberRepository: typeof StaffMember,

    @InjectModel(Block)
    private readonly blockRepository: typeof Block,

    @InjectModel(Advance)
    private readonly advanceRepository: typeof Advance,
  ) {}

  async create(transaction: CreateTransaction) {
    try {
      return this.sequelize.transaction(async (t) => {
        const newTransaction =
          await this.transactionRepository.create<Transaction>(transaction, {
            transaction: t,
          });

        await this.transactionStatusRepository.create(
          {
            transactionId: newTransaction.id,
            status: TransactionStatusEnum.PENDING,
          },
          { transaction: t },
        );

        return newTransaction;
      });
    } catch (e) {
      throw new Error(e);
    }
  }

  async createMultiple(transactions: CreateTransaction[]) {
    try {
      return this.sequelize.transaction(async (t) => {
        const newTransactions =
          await this.transactionRepository.bulkCreate<Transaction>(
            transactions,
            {
              transaction: t,
            },
          );

        newTransactions.forEach(async (newTransaction) => {
          await this.transactionStatusRepository.create(
            {
              transactionId: newTransaction.id,
              status: TransactionStatusEnum.PENDING,
            },
            { transaction: t },
          );
        });

        return newTransactions;
      });
    } catch (e) {
      throw new Error(e);
    }
  }

  async findAll(status?: TransactionStatusEnum) {
    const where = {};

    if (status) {
      where['status'] = status;
    }

    const transactions = await this.transactionRepository.findAll({
      include: [
        Block,
        StaffMember,
        {
          model: TransactionStatus,
          where,
          separate: true,
          order: [['createdAt', 'DESC']],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    return transactions.map((transaction) => {
      return {
        ...transaction.toJSON(),
        block: transaction.block.toJSON(),
        staffMember: transaction.staffMember.toJSON(),
        status: transaction.transactionStatuses[0]?.status,
      };
    });
  }

  async getGroupedTransactions(status?: TransactionStatusEnum) {
    const where = {};

    if (status) {
      where['status'] = status;
    }

    const transactions = await this.transactionRepository.findAll({
      where: {
        date: {
          [Op.gte]: dayjs().startOf('month').toDate(),
          [Op.lte]: dayjs().endOf('month').toDate(),
        },
      },
      include: [
        Block,
        StaffMember,
        {
          model: TransactionStatus,
          where,
          separate: true,
          order: [['createdAt', 'DESC']],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    // Transform into grouped structure
    const grouped = transactions.reduce(
      (acc, transaction) => {
        const dateKey = dayjs(transaction.date).format('YYYY-MM-DD');

        if (!acc[dateKey]) {
          acc[dateKey] = [];
        }

        acc[dateKey].push({
          ...transaction.toJSON(),
          date: dayjs(transaction.date).toDate(),
          block: transaction.block.toJSON(),
          staffMember: transaction.staffMember.toJSON(),
          status: transaction.transactionStatuses[0]?.status,
        });

        return acc;
      },
      {} as Record<string, any[]>,
    );

    // Convert object into array
    return Object.entries(grouped)
      .sort(
        ([dateA], [dateB]) =>
          new Date(dateB).getTime() - new Date(dateA).getTime(),
      )
      .map(([date, txns]) => ({
        date,
        amount: txns.reduce((accumulator, currentValue) => {
          return accumulator + currentValue.amount;
        }, 0),
        transactions: txns,
      }));
  }

  async findById(id: string) {
    try {
      return await this.transactionRepository.findOne<Transaction>({
        where: {
          id,
        },
        include: [Block, StaffMember],
      });
    } catch (e) {
      throw new BadRequestException('No transaction exists');
    }
  }

  async edit(
    id: string,
    editTransaction: CreateTransaction,
    createdBy: string,
    reason: string,
  ) {
    try {
      const transaction = await this.transactionRepository.findOne({
        where: {
          id,
        },
        include: [{ model: TransactionStatus, order: [['createdAt', 'DESC']] }],
      });

      if (!transaction) return new BadRequestException('Transaction not found');

      if (
        transaction.transactionStatuses?.[0]?.status !==
        TransactionStatusEnum.PENDING
      ) {
        return new BadRequestException(
          `Can not update a transaction in ${transaction.transactionStatuses?.[0]?.status} state`,
        );
      }

      return this.sequelize.transaction(async (t) => {
        const replacement = await correctRecord({
          model: this.transactionRepository,
          current: transaction,
          changes: {
            amount: editTransaction.amount,
            staffMemberId: editTransaction.staffMemberId,
            date: editTransaction.date,
            blockId: editTransaction.blockId,
          },
          createdBy,
          reason,
          transaction: t,
        });

        await this.transactionStatusRepository.create(
          {
            transactionId: replacement.id,
            status: TransactionStatusEnum.PENDING,
          },
          { transaction: t },
        );

        return replacement;
      });
    } catch (e) {
      throw new Error(e);
    }
  }

  async checkout(data: CheckoutTransactions) {
    try {
      const transactions =
        await this.transactionRepository.findAll<Transaction>({
          where: {
            id: data?.transactions,
          },
          include: [
            { model: StaffMember, include: [Payout] },
            {
              model: TransactionStatus,
              where: {
                status: TransactionStatusEnum.PENDING,
              },
            },
          ],
        });

      if (!transactions.length)
        return new BadRequestException(`No Transactions selected`);

      // Outstanding (APPROVED, not yet fully REPAID) advances for the
      // workers in this batch, oldest first — README: "advances deducted"
      // at payroll time.
      const staffMemberIds = [
        ...new Set(transactions.map((transaction) => transaction.staffMemberId)),
      ];
      const outstandingAdvances = await this.advanceRepository.findAll({
        where: {
          staffMemberId: staffMemberIds,
          status: AdvanceStatusEnum.APPROVED,
        },
        order: [['createdAt', 'ASC']],
      });
      const advancesByStaffMember = new Map<string, Advance[]>();
      for (const advance of outstandingAdvances) {
        const list = advancesByStaffMember.get(advance.staffMemberId) ?? [];
        list.push(advance);
        advancesByStaffMember.set(advance.staffMemberId, list);
      }

      // Group this batch's transactions by worker, preserving order, so a
      // worker's outstanding advance balance is deducted across however
      // many of their transactions are being checked out together.
      const transactionsByStaffMember = new Map<string, Transaction[]>();
      for (const transaction of transactions) {
        const list =
          transactionsByStaffMember.get(transaction.staffMemberId) ?? [];
        list.push(transaction);
        transactionsByStaffMember.set(transaction.staffMemberId, list);
      }

      const expenses: Record<string, unknown>[] = [];
      const advancesToSave: Advance[] = [];

      for (const [
        staffMemberId,
        staffTransactions,
      ] of transactionsByStaffMember) {
        const advances = advancesByStaffMember.get(staffMemberId) ?? [];
        const totalOutstanding = advances.reduce(
          (total, advance) => total + advance.outstandingBalance,
          0,
        );
        let remainingDeduction = totalOutstanding;

        for (const transaction of staffTransactions) {
          const payout = transaction?.staffMember?.payout?.[0];
          const totalPayable = calculatePluckingPay({
            kgTenths: transaction?.amount,
            freeKgTenths: payout?.huddleRate ?? 0,
            ratePerKg: payout?.amountPerKg,
          });

          const deductionForThisTransaction = Math.min(
            remainingDeduction,
            totalPayable,
          );
          remainingDeduction -= deductionForThisTransaction;

          expenses.push({
            type: 'LEAF_PAYMENT',
            date: data.date,
            payoutMethod: data.payoutMethod,
            payoutIdentity: 'M-Pesa',
            transactionId: transaction?.id,
            amount: totalPayable - deductionForThisTransaction,
            staffMemberId: transaction?.staffMemberId,
          });
        }

        // Apply the amount actually deducted to this worker's advances,
        // oldest first.
        let totalDeducted = totalOutstanding - remainingDeduction;
        for (const advance of advances) {
          if (totalDeducted <= 0) break;

          const reduceBy = Math.min(advance.outstandingBalance, totalDeducted);
          advance.outstandingBalance -= reduceBy;
          totalDeducted -= reduceBy;
          if (advance.outstandingBalance === 0) {
            advance.status = AdvanceStatusEnum.REPAID;
          }
          advancesToSave.push(advance);
        }
      }

      const transactionStatuses = transactions?.map((transaction) => ({
        transactionId: transaction?.id,
        status: TransactionStatusEnum.PAID,
      }));

      await this.sequelize.transaction(async (t) => {
        await this.expenseRepository.bulkCreate(expenses, { transaction: t });

        await this.transactionStatusRepository.bulkCreate(transactionStatuses, {
          transaction: t,
        });

        for (const advance of advancesToSave) {
          await advance.save({ transaction: t });
        }
      });

      return 'Checkout successful';
    } catch (e) {
      throw new Error(e);
    }
  }

  async getPendingTransactions() {
    try {
      const transactions = await this.transactionRepository.findAll({
        include: [
          {
            model: TransactionStatus,
            where: { status: TransactionStatusEnum.PENDING },
          },
          { model: StaffMember, include: [Payout] },
        ],
      });

      return transactions.map((transaction) => {
        const payout = transaction?.staffMember?.payout?.[0];
        transaction.amount = calculatePluckingPay({
          kgTenths: transaction?.amount,
          freeKgTenths: payout?.huddleRate ?? 0,
          ratePerKg: payout?.amountPerKg,
        });
        return transaction;
      });
    } catch (e) {
      throw new Error(e);
    }
  }

  async calculateProgress(startDate: string, endDate: string) {
    try {
      const progress: { name: string; target: number; current: number }[] = [];
      const staffMemberTransactions = await this.transactionRepository.findAll({
        where: {
          date: {
            [Op.between]: [new Date(startDate), new Date(endDate)],
          },
        },
        include: [
          {
            model: StaffMember,
            include: [
              {
                model: Target,
                where: {
                  startDate: {
                    [Op.gte]: new Date(startDate),
                  },
                  endDate: {
                    [Op.lte]: new Date(endDate),
                  },
                },
              },
            ],
          },
        ],
      });

      staffMemberTransactions.forEach((transaction) => {
        const foundItem = progress.find(
          (p) => p.name === transaction.staffMember.name,
        );

        if (foundItem) {
          foundItem.current += transaction.amount;
        } else {
          progress.push({
            name: transaction.staffMember.name,
            current: transaction?.amount,
            target: transaction?.staffMember?.target?.[0]?.amount || 0,
          });
        }
      });

      return progress;
    } catch (e) {
      throw new Error(e);
    }
  }

  async calculateStaffProgress(id: number, startDate: string, endDate: string) {
    try {
      const staffMember = await this.staffMemberRepository.findOne({
        where: {
          id,
        },
        include: [
          {
            model: Target,
            where: {
              startDate: {
                [Op.between]: [new Date(startDate), new Date(endDate)],
              },
            },
          },
        ],
      });
      const transactions = await this.transactionRepository.findAll({
        where: {
          staffMemberId: id,
          date: {
            [Op.between]: [new Date(startDate), new Date(endDate)],
          },
        },
      });

      return {
        target: staffMember?.target?.[0]?.amount || 0,
        amount: transactions?.reduce(
          (accumulator, transaction) => accumulator + transaction.amount,
          0,
        ),
      };
    } catch (e) {
      throw new Error(e);
    }
  }
}
