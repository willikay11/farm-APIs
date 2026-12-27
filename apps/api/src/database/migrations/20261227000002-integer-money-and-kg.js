'use strict';

/**
 * Money is stored as whole shillings and kilos as tenths of a kilo, both
 * integers — no floats for money or kilos. Postgres has a built-in
 * assignment cast from double precision to integer (rounds to nearest),
 * so this is a plain type change; there's no existing data to convert.
 *
 * Unit note: after this migration, Transactions.amount and Targets.amount
 * are tenths-of-kg (16.5kg -> 165); Expenses.amount is whole KES.
 * Payouts.huddleRate (already INTEGER) changes meaning the same way, from
 * whole-kg to tenths-of-kg, with no column type change needed.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('Transactions', 'amount', {
      type: Sequelize.INTEGER,
      allowNull: false,
    });

    await queryInterface.changeColumn('Expenses', 'amount', {
      type: Sequelize.INTEGER,
      allowNull: false,
    });

    await queryInterface.changeColumn('Targets', 'amount', {
      type: Sequelize.INTEGER,
      allowNull: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('Transactions', 'amount', {
      type: Sequelize.FLOAT,
      allowNull: false,
    });

    await queryInterface.changeColumn('Expenses', 'amount', {
      type: Sequelize.FLOAT,
      allowNull: false,
    });

    await queryInterface.changeColumn('Targets', 'amount', {
      type: Sequelize.FLOAT,
      allowNull: false,
    });
  },
};
