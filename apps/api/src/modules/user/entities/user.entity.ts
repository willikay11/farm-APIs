import {
  Table,
  Column,
  Model,
  DataType,
  Default,
  PrimaryKey,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Role } from '@farm/shared';

export enum UserStatus {
  INVITED = 'INVITED',
  ACTIVE = 'ACTIVE',
  LOCKED = 'LOCKED',
}

@Table
export class User extends Model<User> {
  @PrimaryKey
  @Default(DataType.UUIDV4) // auto-generate UUID
  @Column({
    type: DataType.UUID,
  })
  id: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  name: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
    unique: true,
  })
  phoneNumber: string;

  @Column({
    type: DataType.ENUM,
    values: [Role.OWNER, Role.CO_OWNER, Role.MANAGER, Role.VIEWER],
    allowNull: false,
  })
  role: Role;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  pinHash: string | null;

  @Column({
    type: DataType.ENUM,
    values: [UserStatus.INVITED, UserStatus.ACTIVE, UserStatus.LOCKED],
    defaultValue: UserStatus.INVITED,
    allowNull: false,
  })
  status: UserStatus;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  inviteCodeHash: string | null;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  inviteCodeExpiresAt: Date | null;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 0,
  })
  failedPinAttempts: number;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: true })
  createdBy: string | null;

  @BelongsTo(() => User, 'createdBy')
  invitedBy?: User;
}
