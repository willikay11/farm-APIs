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
import { StaffMember } from '../../staff/entities/staff.entity';
import { User } from '../../user/entities/user.entity';
import { AdvanceStatusEnum } from '../enum';

@Table
export class Advance extends Model<Advance> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({
    type: DataType.UUID,
  })
  id: string;

  @ForeignKey(() => StaffMember)
  @Column({ type: DataType.UUID, allowNull: false })
  staffMemberId: string;

  /** Whole KES, as approved. */
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  amount: number;

  /** Whole KES still owed; decremented by checkout() deductions, oldest-first. */
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  outstandingBalance: number;

  @Column({
    type: DataType.ENUM,
    values: [
      AdvanceStatusEnum.PENDING,
      AdvanceStatusEnum.APPROVED,
      AdvanceStatusEnum.REJECTED,
      AdvanceStatusEnum.REPAID,
    ],
    defaultValue: AdvanceStatusEnum.PENDING,
    allowNull: false,
  })
  status: AdvanceStatusEnum;

  /** Why the advance was requested. */
  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  reason: string | null;

  /** Required when status is REJECTED. */
  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  rejectionReason: string | null;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: false })
  requestedBy: string;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: true })
  approvedBy: string | null;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  approvedAt: Date | null;

  @DeletedAt
  declare deletedAt: Date | null;

  @BelongsTo(() => StaffMember)
  staffMember: StaffMember;

  @BelongsTo(() => User, 'requestedBy')
  requestedByUser: User;

  @BelongsTo(() => User, 'approvedBy')
  approvedByUser?: User;
}
