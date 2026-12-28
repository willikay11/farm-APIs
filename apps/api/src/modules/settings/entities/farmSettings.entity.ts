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
import { User } from '../../user/entities/user.entity';

@Table
export class FarmSettings extends Model<FarmSettings> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({
    type: DataType.UUID,
  })
  id: string;

  /** The advance cap, as a whole-number percentage (e.g. 30 -> 30%) of a worker's trailing 30-day pay. */
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  advanceCapPercent: number;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: true })
  updatedBy: string | null;

  @BelongsTo(() => User, 'updatedBy')
  updatedByUser?: User;
}
