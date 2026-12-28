import { Field, Float, InputType, ObjectType, registerEnumType } from '@nestjs/graphql';
import { GraphQLISODateTime } from '@nestjs/graphql';
import { StaffMember } from '../staff/staff.model';
import { User } from '../user/user.model';
import { AdvanceStatusEnum } from './enum';

registerEnumType(AdvanceStatusEnum, { name: 'AdvanceStatus' });

@ObjectType()
export class Advance {
  @Field()
  id: string;

  @Field()
  staffMember: StaffMember;

  /** Whole KES. */
  @Field()
  amount: number;

  /** Whole KES still owed. */
  @Field()
  outstandingBalance: number;

  @Field(() => AdvanceStatusEnum)
  status: AdvanceStatusEnum;

  @Field({ nullable: true })
  reason: string | null;

  @Field({ nullable: true })
  rejectionReason: string | null;

  @Field()
  requestedByUser: User;

  @Field({ nullable: true })
  approvedByUser: User | null;

  @Field(() => GraphQLISODateTime, { nullable: true })
  approvedAt: Date | null;

  @Field(() => GraphQLISODateTime)
  createdAt: Date;

  @Field(() => GraphQLISODateTime)
  updatedAt: Date;
}

@ObjectType()
export class AdvanceCapInfo {
  @Field()
  staffMemberId: string;

  /** Whole KES: advanceCapPercent% of the worker's trailing 30-day pay. */
  @Field()
  cap: number;

  /** Whole KES: sum of outstandingBalance across that worker's APPROVED advances. */
  @Field()
  outstanding: number;

  /** Whole KES: cap - outstanding, floored at 0. */
  @Field()
  available: number;
}

@InputType()
export class RequestAdvance {
  @Field()
  staffMemberId: string;

  @Field(() => Float)
  amount: number;

  @Field({ nullable: true })
  reason?: string;
}
