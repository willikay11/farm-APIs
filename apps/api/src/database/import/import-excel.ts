/**
 * Imports the Google Sheets tea-farm history (exported as .xlsx) into the
 * database, so the farm's records are in the new system from day one.
 *
 * Usage: pnpm --filter api import:excel "docs/data/Tea Farm_ 2025 - 2026.xlsx"
 *
 * Scope (see docs/farm-app-handoff.md and the Stage 1 plan): loads the
 * Blocks, Workers and Daily Pickings sheets. Advances, Weekly/Monthly
 * Payroll and Reports are NOT imported — there's no Advance entity or
 * payroll-history entity yet.
 *
 * Trusts the sheet's own "Kgs Picked" as the historical fact. Does NOT
 * recompute Excess Kgs / Excess Pay with today's pay rules — the per-kg
 * rate changed over time (12 -> 13 KES/kg on 16 Feb 2026), so applying
 * today's rate to old rows would misstate history. Those two columns are
 * read but not stored.
 *
 * Safe to re-run: each imported Transaction gets an externalRef
 * (xlsx:<file>:Daily Pickings:<row>) and is skipped if that ref already
 * exists.
 *
 * Only run this against a .xlsx you trust. The `xlsx` package has open
 * ReDoS and prototype-pollution advisories with no upstream fix; this
 * script is a manual, local, owner-run tool and never parses a file from
 * an untrusted source or the network, but don't point it at one either.
 */
import 'dotenv/config';
import * as path from 'path';
import * as XLSX from 'xlsx';
import { Sequelize } from 'sequelize-typescript';
import { StaffMember } from '../../modules/staff/entities/staff.entity';
import { Payout } from '../../modules/staff/entities/payout.entity';
import { Block } from '../../modules/block/entities/block.entity';
import { Transaction } from '../../modules/transaction/entities/transaction.entity';
import { TransactionStatus } from '../../modules/transaction/entities/transactionStatus.entity';
import { TransactionStatusEnum } from '../../modules/transaction/enum';
import { User } from '../../modules/user/entities/user.entity';
import { Target } from '../../modules/target/entities/target.entity';
import { Expense } from '../../modules/expense/entities/expense.entity';
import { BlockRevision } from '../../modules/block/entities/blockRevision.entity';
import { StaffMemberRevision } from '../../modules/staff/entities/staffMemberRevision.entity';

interface WorkerRow {
  ID?: string;
  Name: string;
  Salary?: number;
  'Hurdle Rate'?: number;
  Active?: 'Yes' | 'No';
}

interface BlockRow {
  ID?: string;
  NAME: string;
}

interface PickingRow {
  Date: number;
  Worker: string;
  Block: string;
  'Kgs Picked': number;
}

const EXCEL_EPOCH_OFFSET_DAYS = 25569; // 1970-01-01 as an Excel serial

function excelSerialToISODate(serial: number): string {
  const utcMs = Math.floor(serial - EXCEL_EPOCH_OFFSET_DAYS) * 86400 * 1000;
  return new Date(utcMs).toISOString().slice(0, 10);
}

async function connect(): Promise<Sequelize> {
  const sequelize = new Sequelize({
    dialect: 'postgres',
    host: process.env.DB_HOST,
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 5432,
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database:
      process.env.NODE_ENV === 'test'
        ? process.env.DB_NAME_TEST
        : process.env.DB_NAME_DEVELOPMENT,
    logging: false,
    models: [
      StaffMember,
      Payout,
      Block,
      Transaction,
      TransactionStatus,
      User,
      Target,
      Expense,
      BlockRevision,
      StaffMemberRevision,
    ],
  });

  await sequelize.authenticate();
  return sequelize;
}

async function importBlocks(rows: BlockRow[]): Promise<Map<string, Block>> {
  const byName = new Map<string, Block>();

  for (const row of rows) {
    if (!row.NAME) continue;

    const [block] = await Block.findOrCreate({
      where: { name: row.NAME },
      paranoid: false, // re-running must find a row even if it was soft-deleted since
      defaults: {
        name: row.NAME,
        // Not in the Blocks sheet; true acreage/bush count is still being
        // measured (see docs/farm-app-handoff.md open questions) — 0 is a
        // placeholder, not a real count.
        noOfBushes: 0,
      } as Partial<Block>,
    });

    byName.set(row.NAME, block);
  }

  return byName;
}

async function importWorkers(
  rows: WorkerRow[],
): Promise<Map<string, StaffMember>> {
  const byName = new Map<string, StaffMember>();

  for (const row of rows) {
    if (!row.Name) continue;

    const salary = Number(row.Salary) || 0;
    const hurdleRateKg = Number(row['Hurdle Rate']) || 0;
    const type = salary > 0 ? 'salaried' : 'day-bug';

    const [staff, created] = await StaffMember.findOrCreate({
      where: { name: row.Name },
      paranoid: false, // re-running must find a row even if it was soft-deleted since
      defaults: {
        name: row.Name,
        type,
        // No photo in the sheet.
        imageUrl: '',
      } as Partial<StaffMember>,
    });

    if (created) {
      await Payout.create({
        staffMemberId: staff.id,
        retainer: salary,
        huddleRate: hurdleRateKg * 10, // tenths of a kg, matching Transaction.amount
        // amountPerKg left at the schema default (12) — this is the
        // *current* pay rate, not a historical figure, and the brief's
        // 13 KES/kg (effective 16 Feb 2026) shouldn't be set here without
        // the owner confirming it. Set it via editPayout before running
        // live payroll.
      } as Partial<Payout>);
    }

    byName.set(row.Name, staff);

    if (row.Active === 'No' && !staff.deletedAt) {
      await staff.destroy(); // soft delete — matches the sheet's "Active: No"
    }
  }

  return byName;
}

async function importDailyPickings(
  rows: PickingRow[],
  sourceFile: string,
  blocksByName: Map<string, Block>,
  staffByName: Map<string, StaffMember>,
): Promise<{ imported: number; skipped: number; unmatched: string[] }> {
  let imported = 0;
  let skipped = 0;
  const unmatched: string[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const sheetRow = i + 5; // data starts at row 5 in the sheet
    const externalRef = `xlsx:${sourceFile}:Daily Pickings:${sheetRow}`;

    const existing = await Transaction.findOne({ where: { externalRef } });
    if (existing) {
      skipped++;
      continue;
    }

    const block = row.Block ? blocksByName.get(row.Block) : undefined;
    const staff = row.Worker ? staffByName.get(row.Worker) : undefined;
    const kg = Number(row['Kgs Picked']);

    if (!block || !staff || Number.isNaN(kg) || !row.Date) {
      unmatched.push(
        `Row ${sheetRow}: worker="${row.Worker}" block="${row.Block}" kg="${row['Kgs Picked']}" date="${row.Date}"` +
          ` — ${!staff ? 'worker not found; ' : ''}${!block ? 'block not found; ' : ''}` +
          `${Number.isNaN(kg) ? 'invalid kg; ' : ''}${!row.Date ? 'invalid date' : ''}`,
      );
      continue;
    }

    const transaction = await Transaction.create({
      staffMemberId: staff.id,
      blockId: block.id,
      amount: Math.round(kg * 10), // tenths of a kg
      date: excelSerialToISODate(row.Date),
      externalRef,
    } as Partial<Transaction>);

    await TransactionStatus.create({
      transactionId: transaction.id,
      status: TransactionStatusEnum.PAID, // historical — already happened
    });

    imported++;
  }

  return { imported, skipped, unmatched };
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Usage: import:excel <path-to-xlsx>');
    process.exit(1);
  }

  const sourceFile = path.basename(filePath);
  const workbook = XLSX.readFile(filePath, { cellDates: false });

  const blockRows = XLSX.utils.sheet_to_json<BlockRow>(
    workbook.Sheets['Blocks'],
  );
  const workerRows = XLSX.utils.sheet_to_json<WorkerRow>(
    workbook.Sheets['Workers'],
  );
  const pickingRows = XLSX.utils.sheet_to_json<PickingRow>(
    workbook.Sheets['Daily Pickings'],
    { range: 3, raw: true },
  );

  const sequelize = await connect();

  try {
    const blocksByName = await importBlocks(blockRows);
    const staffByName = await importWorkers(workerRows);
    const result = await importDailyPickings(
      pickingRows,
      sourceFile,
      blocksByName,
      staffByName,
    );

    console.log(`Blocks: ${blocksByName.size}`);
    console.log(`Workers: ${staffByName.size}`);
    console.log(
      `Daily Pickings: ${result.imported} imported, ${result.skipped} already imported (skipped)`,
    );

    if (result.unmatched.length) {
      console.log(
        `\n${result.unmatched.length} row(s) need manual reconciliation:`,
      );
      for (const line of result.unmatched) console.log(`  - ${line}`);
    }
  } finally {
    await sequelize.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
