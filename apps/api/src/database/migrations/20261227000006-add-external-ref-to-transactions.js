'use strict';

/**
 * Lets imported rows (e.g. from the Excel history) record where they came
 * from, so re-running an import is safe and skips rows already loaded.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Transactions', 'externalRef', {
      type: Sequelize.STRING,
      allowNull: true,
      unique: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Transactions', 'externalRef');
  },
};
