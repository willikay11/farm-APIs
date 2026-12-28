import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { StaffModule } from './modules/staff/staff.module';
import { SequelizeModule } from '@nestjs/sequelize';
import * as process from 'process';
import { ConfigModule } from '@nestjs/config';
import { BlockModule } from './modules/block/block.module';
import { TransactionModule } from './modules/transaction/transaction.module';
import { ExpenseModule } from './modules/expense/expense.module';
import { TargetModule } from './modules/target/target.module';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { RedisModule } from './modules/redis/redis.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { SettingsModule } from './modules/settings/settings.module';
import { AdvanceModule } from './modules/advance/advance.module';
import { KtdaModule } from './modules/ktda/ktda.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
    }),
    SequelizeModule.forRoot({
      dialect: 'postgres',
      host: process.env.DB_HOST,
      port: 5432,
      username: process.env.DB_USER,
      password: process.env.DB_PASS,
      autoLoadModels: true,
      // Schema changes go through src/database/migrations from here on —
      // run `pnpm --filter api db:migrate`. Never flip this back to true.
      synchronize: false,
      logging: false,
      database:
        process.env.NODE_ENV === 'development'
          ? process.env.DB_NAME_DEVELOPMENT
          : process.env.NODE_ENV === 'test'
            ? process.env.DB_NAME_TEST
            : process.env.DB_NAME_PRODUCTION,
    }),
    StaffModule,
    BlockModule,
    TransactionModule,
    ExpenseModule,
    TargetModule,
    AuthModule,
    UserModule,
    RedisModule,
    DashboardModule,
    SettingsModule,
    AdvanceModule,
    KtdaModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
