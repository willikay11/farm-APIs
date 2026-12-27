import { Model } from 'sequelize-typescript';
import { Transaction as SequelizeTransaction } from 'sequelize';

interface ReviseRecordOptions<M extends Model> {
  /** The revision model, e.g. `StaffMemberRevision`, `BlockRevision`. */
  revisionModel: { create: (values: any, options: any) => Promise<unknown> };
  /** The column on the revision model that points back at `current`. */
  idField: string;
  /** The live row being changed — keeps its id. */
  current: M;
  changes: Record<string, unknown>;
  changedBy: string;
  /** Why — required, not guessed. */
  reason: string;
  transaction: SequelizeTransaction;
}

/**
 * For master-data tables other rows reference by id (StaffMember, Block):
 * an edit updates the row in place, after writing down what it looked
 * like right before the change, who changed it, and why. Unlike
 * correct-record.ts, the id never changes, so every foreign key pointing
 * at this row (Payout, Transaction, Target, Expense, Block.owner) stays
 * valid. Callers must run this inside their own `sequelize.transaction`.
 */
export async function reviseRecord<M extends Model>({
  revisionModel,
  idField,
  current,
  changes,
  changedBy,
  reason,
  transaction,
}: ReviseRecordOptions<M>): Promise<M> {
  await revisionModel.create(
    {
      [idField]: (current as any).id,
      previousValues: current.toJSON(),
      changedBy,
      reason,
    },
    { transaction },
  );

  return current.update(changes, { transaction });
}
