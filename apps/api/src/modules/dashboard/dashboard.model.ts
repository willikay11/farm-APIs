import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';

export enum DashboardGroupBy {
  DAY = 'DAY',
  WEEK = 'WEEK',
  MONTH = 'MONTH',
}

registerEnumType(DashboardGroupBy, { name: 'DashboardGroupBy' });

@ObjectType()
export class PeriodKg {
  @Field()
  period: string;

  /** Kg picked, as a whole kg decimal (converted from the stored tenths-of-kg). */
  @Field()
  kg: number;
}

@ObjectType()
export class BlockKg {
  @Field()
  blockId: string;

  @Field()
  blockName: string;

  @Field()
  kg: number;
}

@ObjectType()
export class StaffKg {
  @Field()
  staffMemberId: string;

  @Field()
  staffMemberName: string;

  @Field()
  kg: number;
}

@ObjectType()
export class PickingTotals {
  @Field()
  totalKg: number;

  @Field(() => [PeriodKg])
  byPeriod: PeriodKg[];

  @Field(() => [BlockKg])
  byBlock: BlockKg[];

  @Field(() => [StaffKg])
  byStaffMember: StaffKg[];
}

@ObjectType()
export class PeriodAmount {
  @Field()
  period: string;

  /** Whole KES. */
  @Field()
  amount: number;
}

@ObjectType()
export class StaffAmount {
  @Field()
  staffMemberId: string;

  @Field()
  staffMemberName: string;

  /** Whole KES. */
  @Field()
  amount: number;
}

@ObjectType()
export class PayoutTotals {
  /** Whole KES. */
  @Field()
  totalAmount: number;

  @Field(() => [PeriodAmount])
  byPeriod: PeriodAmount[];

  @Field(() => [StaffAmount])
  byStaffMember: StaffAmount[];
}

@ObjectType()
export class CategoryAmount {
  @Field()
  category: string;

  /** Whole KES. */
  @Field()
  amount: number;
}

@ObjectType()
export class ExpenseTotals {
  /** Whole KES. */
  @Field()
  totalAmount: number;

  @Field(() => [PeriodAmount])
  byPeriod: PeriodAmount[];

  @Field(() => [CategoryAmount])
  byCategory: CategoryAmount[];
}
