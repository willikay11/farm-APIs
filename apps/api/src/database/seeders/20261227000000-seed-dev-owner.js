'use strict';

const bcrypt = require('bcrypt');

/**
 * PIN auth has no password, so a brand-new database has no way to create
 * its first OWNER account — invites can only be sent by an existing OWNER
 * or CO_OWNER. This seeder creates exactly one, for local development only.
 *
 * Phone: 0700000000, PIN: 2580 (not a weak/sequential PIN, but this is a
 * fixed, published dev credential — never run this seeder against a real
 * deployment).
 */
module.exports = {
  up: async (queryInterface) => {
    const pinHash = await bcrypt.hash('2580', 10);

    await queryInterface.bulkInsert('Users', [
      {
        id: queryInterface.sequelize.literal('gen_random_uuid()'),
        name: 'Dev Owner',
        phoneNumber: '0700000000',
        role: 'OWNER',
        status: 'ACTIVE',
        pinHash,
        failedPinAttempts: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  },

  down: async (queryInterface) => {
    await queryInterface.bulkDelete('Users', { phoneNumber: '0700000000' });
  },
};
