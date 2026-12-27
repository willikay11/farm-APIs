import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
  Default,
  PrimaryKey,
} from 'sequelize-typescript';
import { StaffMember } from './staff.entity';
import { User } from '../../user/entities/user.entity';

/**
 * One row per correction to a StaffMember: what the fields were right
 * before the change, who made it, and why. The StaffMember row itself
 * keeps its id and is updated in place (see
 * apps/api/src/core/revise-record.ts) — Payout, Transaction, Target,
 * Expense and Block.owner all reference that id and must stay valid.
 */
@Table
export class StaffMemberRevision extends Model<StaffMemberRevision> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @ForeignKey(() => StaffMember)
  @Column({ type: DataType.UUID, allowNull: false })
  staffMemberId: string;

  @Column({ type: DataType.JSONB, allowNull: false })
  previousValues: Record<string, unknown>;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: false })
  changedBy: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  reason: string;

  @BelongsTo(() => StaffMember)
  staffMember: StaffMember;

  @BelongsTo(() => User, 'changedBy')
  changedByUser?: User;
}
