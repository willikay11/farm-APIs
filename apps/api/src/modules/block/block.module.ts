import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Block } from './entities/block.entity';
import { BlockRevision } from './entities/blockRevision.entity';
import { BlockService } from './block.service';
import { BlockResolver } from './block.resolver';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [SequelizeModule.forFeature([Block, BlockRevision]), AuthModule],
  providers: [BlockService, BlockResolver],
})
export class BlockModule {}
