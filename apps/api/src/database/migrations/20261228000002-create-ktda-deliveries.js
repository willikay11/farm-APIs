'use strict';

/**
 * KtdaDeliveries holds the factory's daily reported kilos, entered by hand
 * from the KTDA SMS/call. It's a kilo record, so it follows the
 * append-only correction pattern (supersedesId + correctionReason, old
 * row soft-deleted) rather than being edited in place — see
 * apps/api/src/core/correct-record.ts and the "Database rules" section of
 * CLAUDE.md. Nothing else references this table by foreign key, so it
 * matches Transaction/Payout/Expense, not StaffMember/Block.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('KtdaDeliveries', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
      },
      date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      // Kilos KTDA reported for that day, in tenths of a kg (matches
      // Transaction.amount's unit).
      reportedKg: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      createdBy: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'Users', key: 'id' },
      },
      supersedesId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'KtdaDeliveries', key: 'id' },
      },
      correctionReason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      deletedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // Only one live (non-corrected) report per day.
    await queryInterface.addIndex('KtdaDeliveries', ['date'], {
      unique: true,
      where: { deletedAt: null },
      name: 'ktda_deliveries_date_live_unique',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('KtdaDeliveries');
  },
};
