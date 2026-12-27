'use strict';

/**
 * Baseline migration: creates the schema exactly as it existed under
 * `synchronize: true` before migrations were introduced. Verified against
 * the live sequelize-typescript model definitions (table/column names),
 * not just the entity source.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Users', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      name: { type: Sequelize.STRING, allowNull: false },
      phoneNumber: { type: Sequelize.STRING, allowNull: false, unique: true },
      password: { type: Sequelize.STRING, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.createTable('StaffMembers', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      name: { type: Sequelize.STRING, allowNull: false },
      imageUrl: { type: Sequelize.STRING, allowNull: false },
      type: {
        type: Sequelize.ENUM('salaried', 'day-bug'),
        allowNull: false,
      },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
      deletedAt: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable('Blocks', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      owner: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'StaffMembers', key: 'id' },
      },
      name: { type: Sequelize.STRING, allowNull: false },
      noOfBushes: { type: Sequelize.INTEGER, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
      deletedAt: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable('Payouts', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      staffMemberId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'StaffMembers', key: 'id' },
      },
      retainer: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      phoneNumber: { type: Sequelize.STRING, allowNull: true },
      huddleRate: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 0 },
      amountPerKg: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 12 },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
      deletedAt: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable('Transactions', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      staffMemberId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'StaffMembers', key: 'id' },
      },
      blockId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'Blocks', key: 'id' },
      },
      amount: { type: Sequelize.FLOAT, allowNull: false },
      date: { type: Sequelize.DATE, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
      deletedAt: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable('TransactionStatuses', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      transactionId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'Transactions', key: 'id' },
      },
      status: {
        type: Sequelize.ENUM('PENDING', 'PROCESSING', 'PAID', 'FAILED'),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.createTable('Expenses', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      staffMemberId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'StaffMembers', key: 'id' },
      },
      transactionId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'Transactions', key: 'id' },
      },
      type: { type: Sequelize.STRING, allowNull: false },
      payoutMethod: { type: Sequelize.STRING, allowNull: false },
      amount: { type: Sequelize.FLOAT, allowNull: false },
      payoutIdentity: { type: Sequelize.STRING, allowNull: true },
      date: { type: Sequelize.DATE, allowNull: false },
      narration: { type: Sequelize.STRING, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.createTable('Targets', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      staffMemberId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'StaffMembers', key: 'id' },
      },
      startDate: { type: Sequelize.DATE, allowNull: false },
      endDate: { type: Sequelize.DATE, allowNull: false },
      amount: { type: Sequelize.FLOAT, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('Targets');
    await queryInterface.dropTable('Expenses');
    await queryInterface.dropTable('TransactionStatuses');
    await queryInterface.dropTable('Transactions');
    await queryInterface.dropTable('Payouts');
    await queryInterface.dropTable('Blocks');
    await queryInterface.dropTable('StaffMembers');
    await queryInterface.dropTable('Users');
  },
};
