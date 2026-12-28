'use strict';

/**
 * Advance entity + payroll-approval flow (README "Stage 2: the owner's
 * daily loop" — advances, capped and owner/co-owner approved).
 *
 * FarmSettings is a single-row table (one owner-editable config value for
 * now: the advance cap, as a percentage of a worker's trailing 30-day pay)
 * — not a generic key-value settings table, since nothing else needs one
 * yet.
 *
 * Nothing references Advances by foreign key, so corrections (if ever
 * needed) would use correctRecord(), not reviseRecord() — see
 * apps/api/src/core/correct-record.ts and CLAUDE.md's "Database rules".
 * No correction mutation is built in this pass.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('FarmSettings', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      advanceCapPercent: { type: Sequelize.INTEGER, allowNull: false },
      updatedBy: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'Users', key: 'id' },
      },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.bulkInsert('FarmSettings', [
      {
        id: queryInterface.sequelize.literal('gen_random_uuid()'),
        advanceCapPercent: 30,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    await queryInterface.createTable('Advances', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      staffMemberId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'StaffMembers', key: 'id' },
      },
      // Whole KES, both columns.
      amount: { type: Sequelize.INTEGER, allowNull: false },
      outstandingBalance: { type: Sequelize.INTEGER, allowNull: false },
      status: {
        type: Sequelize.ENUM('PENDING', 'APPROVED', 'REJECTED', 'REPAID'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      reason: { type: Sequelize.TEXT, allowNull: true },
      rejectionReason: { type: Sequelize.TEXT, allowNull: true },
      requestedBy: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'Users', key: 'id' },
      },
      approvedBy: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'Users', key: 'id' },
      },
      approvedAt: { type: Sequelize.DATE, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
      deletedAt: { type: Sequelize.DATE, allowNull: true },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('Advances');
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_Advances_status";',
    );

    await queryInterface.dropTable('FarmSettings');
  },
};
