import { Test } from '@nestjs/testing';
import { AppModule } from '../app.module';
import { INestApplication } from '@nestjs/common';
import { User } from '../../src/modules/user/entities/user.entity';
import * as jwt from 'jsonwebtoken';
import { Sequelize } from 'sequelize-typescript';
import { Role } from '@farm/shared';
import { FarmSettings } from '../modules/settings/entities/farmSettings.entity';

export class IntegrationTestManager {
  public httpServer: any;
  private app: INestApplication;
  private jwtSecret = process.env.SECRET_CODE || 'test-secret';
  private testUser: User;

  async beforeAll(): Promise<void> {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    this.app = moduleRef.createNestApplication();
    await this.app.init();

    this.httpServer = this.app.getHttpServer();

    const sequelize = this.app.get(Sequelize);

    // 👇 Ensure DB is in sync with your models
    await sequelize.sync();

    // 👇 Find or create test user
    this.testUser = await User.findOne({
      where: { phoneNumber: '0721556556' },
    });
    if (!this.testUser) {
      this.testUser = await User.findOrCreate({
        where: { phoneNumber: '0721556556' },
        defaults: {
          name: 'Test User',
          role: Role.OWNER,
        },
      }).then(([user]) => user);
    }

    // 👇 sequelize.sync() creates the table but, unlike the real
    // migration (20261228000001-create-advances-and-farm-settings.js),
    // doesn't seed the one FarmSettings row every environment needs.
    const existingSettings = await FarmSettings.findOne();
    if (!existingSettings) {
      await FarmSettings.create({ advanceCapPercent: 30 });
    }
  }

  async afterAll() {
    if (this.app) {
      const sequelize = this.app.get(Sequelize);
      // await sequelize.truncate({ cascade: true });
      await this.app.close();
    }
  }

  getAuthTokenForTestUser(): string {
    const payload = {
      phoneNumber: this.testUser.phoneNumber,
      sub: this.testUser.id,
      role: this.testUser.role,
    };
    return jwt.sign(payload, this.jwtSecret, { expiresIn: '1h' });
  }

  /** Creates (or reuses) a real User row with the given role, and returns a signed token for it. */
  async createAndLoginAs(role: Role, phoneNumber: string): Promise<string> {
    const [user] = await User.findOrCreate({
      where: { phoneNumber },
      defaults: { name: `Test ${role}`, role },
    });

    const payload = {
      phoneNumber: user.phoneNumber,
      sub: user.id,
      role: user.role,
    };
    return jwt.sign(payload, this.jwtSecret, { expiresIn: '1h' });
  }
}
