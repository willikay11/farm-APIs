import { Field, InputType, ObjectType, Float } from '@nestjs/graphql';
import { User } from '../user/user.model';

@ObjectType()
export class KtdaDelivery {
  @Field()
  id: string;

  @Field()
  date: string;

  @Field()
  reportedKg: number;

  @Field(() => User, { nullable: true })
  createdByUser?: User;

  @Field()
  createdAt: string;

  @Field()
  updatedAt: string;
}

@ObjectType()
export class KtdaGapDay {
  @Field()
  date: string;

  /** Whole kg picked on the farm that day. */
  @Field(() => Float)
  farmKg: number;

  /** Whole kg KTDA reported for that day. */
  @Field(() => Float)
  ktdaKg: number;

  /** farmKg - ktdaKg, in whole kg. Positive means the farm picked more than KTDA reported. */
  @Field(() => Float)
  gapKg: number;

  /** (farmKg - ktdaKg) / farmKg * 100. Null when farmKg is 0 (can't compute a %). */
  @Field(() => Float, { nullable: true })
  gapPercent: number | null;

  /** Average gapPercent over the preceding reported days (needs at least 7). Null until then. */
  @Field(() => Float, { nullable: true })
  rollingBaselinePercent: number | null;

  @Field()
  alertTriggered: boolean;
}

@InputType()
export class RecordKtdaDelivery {
  @Field()
  date: string;

  @Field(() => Float)
  reportedKg: number;
}

@InputType()
export class CorrectKtdaDelivery {
  @Field()
  date: string;

  @Field(() => Float)
  reportedKg: number;

  @Field()
  reason: string;
}
