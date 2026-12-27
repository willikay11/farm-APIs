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
import { Block } from './block.entity';
import { User } from '../../user/entities/user.entity';

/** One row per correction to a Block — see StaffMemberRevision for why. */
@Table
export class BlockRevision extends Model<BlockRevision> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @ForeignKey(() => Block)
  @Column({ type: DataType.UUID, allowNull: false })
  blockId: string;

  @Column({ type: DataType.JSONB, allowNull: false })
  previousValues: Record<string, unknown>;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: false })
  changedBy: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  reason: string;

  @BelongsTo(() => Block)
  block: Block;

  @BelongsTo(() => User, 'changedBy')
  changedByUser?: User;
}
