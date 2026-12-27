'use strict';

/**
 * "No kilo, payment or stock change is ever deleted; corrections are new
 * records that point to the old one."
 *
 * Transactions, Payouts and Expenses are "value" rows nothing else
 * references by foreign key, so their corrections fully replace the row
 * (supersedesId + correctionReason, old row soft-deleted) — see
 * apps/api/src/core/correct-record.ts.
 *
 * StaffMembers and Blocks are master data: Payouts, Transactions,
 * Targets, Expenses and Blocks.owner all reference their id. Replacing
 * the row on every edit would orphan those references, so instead the
 * row is updated in place and a *Revision table records what changed,
 * who, and why — see apps/api/src/core/revise-record.ts.
 *
 * Expenses also gets a deletedAt column here: unlike the other four
 * tables it had no paranoid/soft-delete support at all before this.
 */
const REPLACED_TABLES = ['Payouts', 'Transactions', 'Expenses'];
const REVISED_TABLES = ['StaffMembers', 'Blocks'];

module.exports = {
  async up(queryInterface, Sequelize) {
    for (const table of [...REPLACED_TABLES, ...REVISED_TABLES]) {
      await queryInterface.addColumn(table, 'createdBy', {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'Users', key: 'id' },
      });
    }

    for (const table of REPLACED_TABLES) {
      await queryInterface.addColumn(table, 'supersedesId', {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: table, key: 'id' },
      });

      await queryInterface.addColumn(table, 'correctionReason', {
        type: Sequelize.TEXT,
        allowNull: true,
      });
    }

    await queryInterface.addColumn('Expenses', 'deletedAt', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.createTable('StaffMemberRevisions', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      staffMemberId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'StaffMembers', key: 'id' },
      },
      previousValues: { type: Sequelize.JSONB, allowNull: false },
      changedBy: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'Users', key: 'id' },
      },
      reason: { type: Sequelize.TEXT, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.createTable('BlockRevisions', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      blockId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'Blocks', key: 'id' },
      },
      previousValues: { type: Sequelize.JSONB, allowNull: false },
      changedBy: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'Users', key: 'id' },
      },
      reason: { type: Sequelize.TEXT, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('BlockRevisions');
    await queryInterface.dropTable('StaffMemberRevisions');

    await queryInterface.removeColumn('Expenses', 'deletedAt');

    for (const table of REPLACED_TABLES) {
      await queryInterface.removeColumn(table, 'correctionReason');
      await queryInterface.removeColumn(table, 'supersedesId');
    }

    for (const table of [...REPLACED_TABLES, ...REVISED_TABLES]) {
      await queryInterface.removeColumn(table, 'createdBy');
    }
  },
};
