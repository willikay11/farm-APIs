import { Global, Module } from '@nestjs/common';
import { SMS_SERVICE } from './sms.service';
import { ConsoleSmsService } from './console-sms.service';
import { AfricasTalkingSmsService } from './africas-talking-sms.service';

@Global()
@Module({
  providers: [
    {
      provide: SMS_SERVICE,
      // useFactory runs lazily during DI resolution, after ConfigModule has
      // loaded .env — unlike a useClass ternary, which would be evaluated
      // too early (at module-require time) to see AT_API_KEY reliably.
      useFactory: () =>
        process.env.AT_API_KEY
          ? new AfricasTalkingSmsService()
          : new ConsoleSmsService(),
    },
  ],
  exports: [SMS_SERVICE],
})
export class SmsModule {}
