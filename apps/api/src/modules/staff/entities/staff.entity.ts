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
import { Payout } from './payout.entity';
import { Block } from '../../block/entities/block.entity';
import { Transaction } from '../../transaction/entities/transaction.entity';
import { Target } from '../../target/entities/target.entity';
import { User } from '../../user/entities/user.entity';

@Table
export class StaffMember extends Model<StaffMember> {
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
  })
  imageUrl: string;

  @Column({
    type: DataType.ENUM,
    values: ['salaried', 'day-bug'],
    allowNull: false,
  })
  type: string;

  // id never changes on correction — Payout, Transaction, Target, Expense
  // and Block.owner all reference it by FK. Edits go through
  // src/core/revise-record.ts, which updates this row in place and logs
  // a StaffMemberRevision (who, when, why, previous values).
  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: true })
  createdBy: string | null;

  @DeletedAt
  declare deletedAt: Date | null;

  @BelongsTo(() => User, 'createdBy')
  createdByUser?: User;

  @HasMany(() => Payout)
  payout: Payout[];

  @HasMany(() => Block)
  block: Block[];

  @HasMany(() => Transaction)
  transactions: Transaction[];

  @HasMany(() => Target)
  target: Target[];
}
