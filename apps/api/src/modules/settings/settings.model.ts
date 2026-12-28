import { Field, GraphQLISODateTime, ObjectType } from '@nestjs/graphql';
import { User } from '../user/user.model';

@ObjectType()
export class FarmSettings {
  @Field()
  id: string;

  @Field()
  advanceCapPercent: number;

  @Field({ nullable: true })
  updatedByUser: User | null;

  @Field(() => GraphQLISODateTime)
  updatedAt: Date;
}
