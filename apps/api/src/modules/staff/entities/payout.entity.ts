import {
  Table,
  Column,
  Model,
  DataType,
  DeletedAt,
  ForeignKey,
  BelongsTo,
  Default,
  PrimaryKey,
} from 'sequelize-typescript';
import { StaffMember } from './staff.entity';
import { User } from '../../user/entities/user.entity';

@Table
export class Payout extends Model<Payout> {
  @PrimaryKey
  @Default(DataType.UUIDV4) // auto-generate UUID
  @Column({
    type: DataType.UUID,
  })
  id: string;

  @ForeignKey(() => StaffMember)
  @Column({ type: DataType.UUID, allowNull: false })
  staffMemberId: string;

  /** Monthly salary, in whole KES. */
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 0,
  })
  retainer: number;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  phoneNumber: string;

  /** The free kg before pay starts, in tenths of a kg (16kg -> 160). */
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
    defaultValue: 0,
  })
  huddleRate: number;

  /** KES paid per whole kg above huddleRate. */
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 12,
  })
  amountPerKg: number;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: true })
  createdBy: string | null;

  @ForeignKey(() => Payout)
  @Column({ type: DataType.UUID, allowNull: true })
  supersedesId: string | null;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  correctionReason: string | null;

  @DeletedAt
  declare deletedAt: Date | null;

  @BelongsTo(() => StaffMember)
  staffMember: StaffMember;

  @BelongsTo(() => User, 'createdBy')
  createdByUser?: User;

  @BelongsTo(() => Payout, 'supersedesId')
  supersedes?: Payout;
}
