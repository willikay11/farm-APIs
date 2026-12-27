import { Module, forwardRef } from '@nestjs/common';
import { UserService } from './user.service';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from './entities/user.entity';
import { UserResolver } from './user.resolver';
import { SmsModule } from '../sms/sms.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    SequelizeModule.forFeature([User]),
    SmsModule,
    forwardRef(() => AuthModule), // AuthModule imports UserModule; UserResolver's guards need AuthService
  ],
  providers: [UserService, UserResolver],
  exports: [UserService],
})
export class UserModule {}
