import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Op } from 'sequelize';
import * as dayjs from 'dayjs';
import { KtdaDelivery } from './entities/ktdaDelivery.entity';
import { Transaction } from '../transaction/entities/transaction.entity';
import { User } from '../user/entities/user.entity';
import { correctRecord } from '../../core/correct-record';
import { RecordKtdaDelivery, CorrectKtdaDelivery } from './ktda.model';

/**
 * Rolling baseline window for the gap-alert threshold: the preceding
 * reported days (not calendar days, since KTDA doesn't report every day
 * — e.g. no delivery on a Sunday), per the confirmed design.
 */
const ROLLING_WINDOW_SIZE = 14;
const ROLLING_WINDOW_MIN_DAYS = 7;
const ALERT_BUFFER_PERCENT = 2;
const ALERT_FLOOR_PERCENT = 3;

@Injectable()
export class KtdaService {
  constructor(
    private readonly sequelize: Sequelize,
    @InjectModel(KtdaDelivery)
    private readonly ktdaDeliveryRepository: typeof KtdaDelivery,
    @InjectModel(Transaction)
    private readonly transactionRepository: typeof Transaction,
  ) {}

  private async findLiveForDate(date: string): Promise<KtdaDelivery | null> {
    return this.ktdaDeliveryRepository.findOne({ where: { date } });
  }

  private async findOneWithIncludes(id: string): Promise<KtdaDelivery> {
    return this.ktdaDeliveryRepository.findOne({
      where: { id },
      include: [{ model: User, as: 'createdByUser' }],
      rejectOnEmpty: true,
    });
  }

  async record(
    input: RecordKtdaDelivery,
    createdBy: string,
  ): Promise<KtdaDelivery> {
    const existing = await this.findLiveForDate(input.date);
    if (existing) {
      throw new BadRequestException(
        `A KTDA delivery is already recorded for ${input.date}. Use the correction mutation to change it.`,
      );
    }

    const created = await this.ktdaDeliveryRepository.create({
      date: input.date,
      reportedKg: input.reportedKg,
      createdBy,
    });

    return this.findOneWithIncludes(created.id);
  }

  async correct(
    input: CorrectKtdaDelivery,
    createdBy: string,
  ): Promise<KtdaDelivery> {
    const existing = await this.findLiveForDate(input.date);
    if (!existing) {
      throw new BadRequestException(
        `No KTDA delivery is recorded for ${input.date} to correct.`,
      );
    }

    const replacement = await this.sequelize.transaction(async (t) => {
      return correctRecord({
        model: this.ktdaDeliveryRepository,
        current: existing,
        changes: { reportedKg: input.reportedKg },
        createdBy,
        reason: input.reason,
        transaction: t,
      });
    });

    return this.findOneWithIncludes(replacement.id);
  }

  async getGapReport(startDate: string, endDate: string) {
    const lookbackStart = dayjs(startDate)
      .subtract(ROLLING_WINDOW_SIZE * 2, 'day')
      .format('YYYY-MM-DD');

    const deliveries = await this.ktdaDeliveryRepository.findAll({
      where: { date: { [Op.between]: [lookbackStart, endDate] } },
      order: [['date', 'ASC']],
    });

    if (!deliveries.length) return [];

    const transactions = await this.transactionRepository.findAll({
      where: {
        date: {
          [Op.between]: [
            new Date(lookbackStart),
            dayjs(endDate).endOf('day').toDate(),
          ],
        },
      },
    });

    const farmKgTenthsByDay = new Map<string, number>();
    for (const transaction of transactions) {
      const day = dayjs(transaction.date).format('YYYY-MM-DD');
      farmKgTenthsByDay.set(
        day,
        (farmKgTenthsByDay.get(day) ?? 0) + transaction.amount,
      );
    }

    const recentGapPercents: number[] = [];
    const report: {
      date: string;
      farmKg: number;
      ktdaKg: number;
      gapKg: number;
      gapPercent: number | null;
      rollingBaselinePercent: number | null;
      alertTriggered: boolean;
    }[] = [];

    for (const delivery of deliveries) {
      const farmKg = (farmKgTenthsByDay.get(delivery.date) ?? 0) / 10;
      const ktdaKg = delivery.reportedKg / 10;
      const gapKg = farmKg - ktdaKg;
      const gapPercent = farmKg > 0 ? (gapKg / farmKg) * 100 : null;

      const windowSample = recentGapPercents.slice(-ROLLING_WINDOW_SIZE);
      const rollingBaselinePercent =
        windowSample.length >= ROLLING_WINDOW_MIN_DAYS
          ? windowSample.reduce((sum, v) => sum + v, 0) / windowSample.length
          : null;

      const threshold =
        rollingBaselinePercent !== null
          ? Math.max(rollingBaselinePercent + ALERT_BUFFER_PERCENT, ALERT_FLOOR_PERCENT)
          : null;

      const alertTriggered =
        gapPercent !== null &&
        threshold !== null &&
        gapPercent > 0 &&
        gapPercent > threshold;

      report.push({
        date: delivery.date,
        farmKg,
        ktdaKg,
        gapKg,
        gapPercent,
        rollingBaselinePercent,
        alertTriggered,
      });

      if (gapPercent !== null) recentGapPercents.push(gapPercent);
    }

    return report.filter((day) => day.date >= startDate);
  }
}
