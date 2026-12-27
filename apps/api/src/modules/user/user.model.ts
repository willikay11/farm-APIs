import {
  Field,
  InputType,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { Role } from '@farm/shared';
import { UserStatus } from './entities/user.entity';

registerEnumType(Role, { name: 'Role' });
registerEnumType(UserStatus, { name: 'UserStatus' });

@ObjectType()
export class User {
  @Field({ nullable: true })
  id: string;

  @Field()
  name: string;

  @Field()
  phoneNumber: string;

  @Field(() => Role)
  role: Role;

  @Field(() => UserStatus)
  status: UserStatus;

  @Field()
  createdAt: string;

  @Field()
  updatedAt: string;
}

@InputType()
export class InviteUser {
  @Field()
  name: string;

  @Field()
  phoneNumber: string;

  @Field(() => Role)
  role: Role;
}
