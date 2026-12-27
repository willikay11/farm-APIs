import { Model } from 'sequelize-typescript';
import { Transaction as SequelizeTransaction } from 'sequelize';

interface CorrectRecordOptions<M extends Model> {
  /** The sequelize-typescript model class, e.g. `Transaction`, `Block`. */
  model: { create: (values: any, options: any) => Promise<any> };
  /** The row being corrected. */
  current: M;
  /** Fields to change on the replacement row. */
  changes: Record<string, unknown>;
  /** Who is making the correction. */
  createdBy: string;
  /** Why — required, not guessed. */
  reason: string;
  transaction: SequelizeTransaction;
}

/**
 * "No kilo, payment or stock change is ever deleted; corrections are new
 * records that point to the old one." Inserts a new row carrying the
 * change, pointing back at the row it replaces, then soft-deletes the old
 * row (every model this is used on is paranoid). Callers must run this
 * inside their own `sequelize.transaction`.
 */
export async function correctRecord<M extends Model>({
  model,
  current,
  changes,
  createdBy,
  reason,
  transaction,
}: CorrectRecordOptions<M>): Promise<M> {
  const previous = current.toJSON() as Record<string, unknown>;

  delete previous.id;
  delete previous.createdAt;
  delete previous.updatedAt;
  delete previous.deletedAt;
  delete previous.createdBy;
  delete previous.supersedesId;
  delete previous.correctionReason;

  const replacement = await model.create(
    {
      ...previous,
      ...changes,
      createdBy,
      supersedesId: (current as any).id,
      correctionReason: reason,
    },
    { transaction },
  );

  await current.destroy({ transaction });

  return replacement as M;
}
