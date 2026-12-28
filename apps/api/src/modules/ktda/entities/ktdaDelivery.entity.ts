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
import { User } from '../../user/entities/user.entity';

@Table
export class KtdaDelivery extends Model<KtdaDelivery> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @Column({ type: DataType.DATEONLY, allowNull: false })
  date: string;

  /** Kilos KTDA reported for that day, in tenths of a kg. */
  @Column({ type: DataType.INTEGER, allowNull: false })
  reportedKg: number;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: false })
  createdBy: string;

  @ForeignKey(() => KtdaDelivery)
  @Column({ type: DataType.UUID, allowNull: true })
  supersedesId: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  correctionReason: string | null;

  @DeletedAt
  declare deletedAt: Date | null;

  @BelongsTo(() => User, 'createdBy')
  createdByUser?: User;

  @BelongsTo(() => KtdaDelivery, 'supersedesId')
  supersedes?: KtdaDelivery;
}
