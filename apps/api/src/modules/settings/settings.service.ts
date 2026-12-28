import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { FarmSettings } from './entities/farmSettings.entity';
import { User } from '../user/entities/user.entity';

@Injectable()
export class SettingsService {
  constructor(
    @InjectModel(FarmSettings)
    private readonly farmSettingsRepository: typeof FarmSettings,
  ) {}

  /** There is exactly one FarmSettings row; this never creates a second one. */
  async get(): Promise<FarmSettings> {
    const settings = await this.farmSettingsRepository.findOne({
      include: [User],
      order: [['createdAt', 'ASC']],
    });

    if (!settings) {
      throw new Error('FarmSettings row is missing — check the seed migration.');
    }

    return settings;
  }

  async updateAdvanceCapPercent(
    advanceCapPercent: number,
    updatedBy: string,
  ): Promise<FarmSettings> {
    const settings = await this.get();

    settings.advanceCapPercent = advanceCapPercent;
    settings.updatedBy = updatedBy;
    await settings.save();

    return this.get();
  }
}
