'use strict';

/**
 * Replaces phone+password login with SMS-invite + PIN: the owner invites
 * someone by phone number, they claim the invite with the code they were
 * texted and set a PIN, and log in with phone+PIN from then on.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Users', 'pinHash', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn('Users', 'status', {
      type: Sequelize.ENUM('INVITED', 'ACTIVE', 'LOCKED'),
      allowNull: false,
      defaultValue: 'INVITED',
    });

    await queryInterface.addColumn('Users', 'inviteCodeHash', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn('Users', 'inviteCodeExpiresAt', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.addColumn('Users', 'failedPinAttempts', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.addColumn('Users', 'createdBy', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'Users', key: 'id' },
    });

    await queryInterface.removeColumn('Users', 'password');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.addColumn('Users', 'password', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: '',
    });

    await queryInterface.removeColumn('Users', 'createdBy');
    await queryInterface.removeColumn('Users', 'failedPinAttempts');
    await queryInterface.removeColumn('Users', 'inviteCodeExpiresAt');
    await queryInterface.removeColumn('Users', 'inviteCodeHash');
    await queryInterface.removeColumn('Users', 'status');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_Users_status";');
    await queryInterface.removeColumn('Users', 'pinHash');
  },
};
