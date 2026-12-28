import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import * as dayjs from 'dayjs';
import { Op } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { calculatePluckingPay } from '@farm/shared';
import { Advance } from './entities/advance.entity';
import { AdvanceStatusEnum } from './enum';
import { RequestAdvance, AdvanceCapInfo } from './advance.model';
import { StaffMember } from '../staff/entities/staff.entity';
import { Payout } from '../staff/entities/payout.entity';
import { Transaction } from '../transaction/entities/transaction.entity';
import { User } from '../user/entities/user.entity';
import { Expense } from '../expense/entities/expense.entity';
import { SettingsService } from '../settings/settings.service';

export const ADVANCE_PAYMENT = 'ADVANCE_PAYMENT';
const TRAILING_PAY_WINDOW_DAYS = 30;

@Injectable()
export class AdvanceService {
  constructor(
    private readonly sequelize: Sequelize,
    private readonly settingsService: SettingsService,

    @InjectModel(Advance)
    private readonly advanceRepository: typeof Advance,

    @InjectModel(StaffMember)
    private readonly staffMemberRepository: typeof StaffMember,

    @InjectModel(Transaction)
    private readonly transactionRepository: typeof Transaction,

    @InjectModel(Expense)
    private readonly expenseRepository: typeof Expense,
  ) {}

  /** calculatePluckingPay() summed over this worker's picking transactions in the trailing window, any status. */
  private async calculateTrailingPay(staffMemberId: string): Promise<number> {
    const staffMember = await this.staffMemberRepository.findOne({
      where: { id: staffMemberId },
      include: [Payout],
    });

    if (!staffMember) {
      throw new NotFoundException('Staff member not found');
    }

    const payout = staffMember.payout?.[0];

    const transactions = await this.transactionRepository.findAll({
      where: {
        staffMemberId,
        date: {
          [Op.gte]: dayjs()
            .subtract(TRAILING_PAY_WINDOW_DAYS, 'day')
            .toDate(),
        },
      },
    });

    return transactions.reduce(
      (total, transaction) =>
        total +
        calculatePluckingPay({
          kgTenths: transaction.amount,
          freeKgTenths: payout?.huddleRate ?? 0,
          ratePerKg: payout?.amountPerKg ?? 0,
        }),
      0,
    );
  }

  async getCapInfo(staffMemberId: string): Promise<AdvanceCapInfo> {
    const settings = await this.settingsService.get();
    const trailingPay = await this.calculateTrailingPay(staffMemberId);
    const cap = Math.floor(
      (trailingPay * settings.advanceCapPercent) / 100,
    );

    const outstandingAdvances = await this.advanceRepository.findAll({
      where: { staffMemberId, status: AdvanceStatusEnum.APPROVED },
    });
    const outstanding = outstandingAdvances.reduce(
      (total, advance) => total + advance.outstandingBalance,
      0,
    );

    return {
      staffMemberId,
      cap,
      outstanding,
      available: Math.max(cap - outstanding, 0),
    };
  }

  async request(input: RequestAdvance, requestedBy: string): Promise<Advance> {
    if (!Number.isInteger(input.amount) || input.amount <= 0) {
      throw new BadRequestException('Advance amount must be a positive whole number of KES');
    }

    const capInfo = await this.getCapInfo(input.staffMemberId);

    if (input.amount > capInfo.available) {
      throw new BadRequestException(
        `Advance amount (${input.amount}) exceeds the available cap (${capInfo.available}): ` +
          `cap is ${capInfo.cap}, already ${capInfo.outstanding} outstanding`,
      );
    }

    const created = await this.advanceRepository.create({
      staffMemberId: input.staffMemberId,
      amount: input.amount,
      outstandingBalance: 0,
      status: AdvanceStatusEnum.PENDING,
      reason: input.reason ?? null,
      requestedBy,
    });

    return this.findOneWithIncludes(created.id);
  }

  private async findOneWithIncludes(id: string): Promise<Advance> {
    const advance = await this.advanceRepository.findOne({
      where: { id },
      include: [
        StaffMember,
        { model: User, as: 'requestedByUser' },
        { model: User, as: 'approvedByUser' },
      ],
    });

    if (!advance) {
      throw new NotFoundException('Advance not found');
    }

    return advance;
  }

  async approve(
    id: string,
    payoutMethod: string,
    approvedBy: string,
  ): Promise<Advance> {
    const advance = await this.advanceRepository.findOne({ where: { id } });

    if (!advance) {
      throw new NotFoundException('Advance not found');
    }

    if (advance.status !== AdvanceStatusEnum.PENDING) {
      throw new BadRequestException(
        `Cannot approve an advance in ${advance.status} state`,
      );
    }

    // Re-check the cap: other advances may have been approved since this
    // one was requested.
    const capInfo = await this.getCapInfo(advance.staffMemberId);

    if (advance.amount > capInfo.available) {
      throw new BadRequestException(
        `Advance amount (${advance.amount}) now exceeds the available cap (${capInfo.available})`,
      );
    }

    return this.sequelize.transaction(async (t) => {
      advance.status = AdvanceStatusEnum.APPROVED;
      advance.outstandingBalance = advance.amount;
      advance.approvedBy = approvedBy;
      advance.approvedAt = new Date();
      await advance.save({ transaction: t });

      await this.expenseRepository.create(
        {
          type: ADVANCE_PAYMENT,
          date: new Date().toISOString(),
          payoutMethod,
          payoutIdentity: 'M-Pesa',
          amount: advance.amount,
          staffMemberId: advance.staffMemberId,
          narration: `Advance payment for advance ${advance.id}`,
        },
        { transaction: t },
      );
    }).then(() => this.findOneWithIncludes(advance.id));
  }

  async reject(id: string, reason: string, approvedBy: string): Promise<Advance> {
    const advance = await this.advanceRepository.findOne({ where: { id } });

    if (!advance) {
      throw new NotFoundException('Advance not found');
    }

    if (advance.status !== AdvanceStatusEnum.PENDING) {
      throw new BadRequestException(
        `Cannot reject an advance in ${advance.status} state`,
      );
    }

    advance.status = AdvanceStatusEnum.REJECTED;
    advance.rejectionReason = reason;
    advance.approvedBy = approvedBy;
    advance.approvedAt = new Date();
    await advance.save();

    return this.findOneWithIncludes(advance.id);
  }

  async findAll(staffMemberId?: string, status?: AdvanceStatusEnum) {
    const where: Record<string, unknown> = {};
    if (staffMemberId) where.staffMemberId = staffMemberId;
    if (status) where.status = status;

    return this.advanceRepository.findAll({
      where,
      include: [
        StaffMember,
        { model: User, as: 'requestedByUser' },
        { model: User, as: 'approvedByUser' },
      ],
      order: [['createdAt', 'DESC']],
    });
  }
}
