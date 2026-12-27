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
import { Transaction } from '../../transaction/entities/transaction.entity';
import { User } from '../../user/entities/user.entity';

@Table
export class Expense extends Model<Expense> {
  @PrimaryKey
  @Default(DataType.UUIDV4) // auto-generate UUID
  @Column({
    type: DataType.UUID,
  })
  id: string;

  @ForeignKey(() => StaffMember)
  @Column({ type: DataType.UUID, allowNull: true })
  staffMemberId: string;

  @ForeignKey(() => Transaction)
  @Column({ type: DataType.UUID, allowNull: true })
  transactionId: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  type: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  payoutMethod: string;

  /** Whole KES. */
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  amount: number;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  payoutIdentity: string;

  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  date: string;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  narration: string;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: true })
  createdBy: string | null;

  @ForeignKey(() => Expense)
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

  @BelongsTo(() => Transaction)
  transactions: Transaction[];

  @BelongsTo(() => User, 'createdBy')
  createdByUser?: User;

  @BelongsTo(() => Expense, 'supersedesId')
  supersedes?: Expense;
}
