import {
  Table,
  Column,
  Model,
  DataType,
  DeletedAt,
  ForeignKey,
  BelongsTo,
  HasMany,
  Default,
  PrimaryKey,
} from 'sequelize-typescript';
import { StaffMember } from '../../staff/entities/staff.entity';
import { Block } from '../../block/entities/block.entity';
import { TransactionStatus } from './transactionStatus.entity';
import { User } from '../../user/entities/user.entity';

@Table
export class Transaction extends Model<Transaction> {
  @PrimaryKey
  @Default(DataType.UUIDV4) // auto-generate UUID
  @Column({
    type: DataType.UUID,
  })
  id: string;

  @ForeignKey(() => StaffMember)
  @Column({ type: DataType.UUID, allowNull: false })
  staffMemberId: string;

  @ForeignKey(() => Block)
  @Column({ type: DataType.UUID, allowNull: false })
  blockId: string;

  /** Kilos picked, in tenths of a kg (16.5kg -> 165). */
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  amount: number;

  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  date: string;

  /** Set only on rows loaded by the Excel history import, for idempotency. */
  @Column({
    type: DataType.STRING,
    allowNull: true,
    unique: true,
  })
  externalRef: string | null;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: true })
  createdBy: string | null;

  @ForeignKey(() => Transaction)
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

  @BelongsTo(() => Block)
  block: Block;

  @BelongsTo(() => User, 'createdBy')
  createdByUser?: User;

  @BelongsTo(() => Transaction, 'supersedesId')
  supersedes?: Transaction;

  @HasMany(() => TransactionStatus)
  transactionStatuses: TransactionStatus[];
}
