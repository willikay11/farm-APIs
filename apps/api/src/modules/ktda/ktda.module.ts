import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { KtdaDelivery } from './entities/ktdaDelivery.entity';
import { Transaction } from '../transaction/entities/transaction.entity';
import { KtdaService } from './ktda.service';
import { KtdaResolver } from './ktda.resolver';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    SequelizeModule.forFeature([KtdaDelivery, Transaction]),
    AuthModule,
  ],
  providers: [KtdaService, KtdaResolver],
})
export class KtdaModule {}
