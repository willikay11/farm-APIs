import { Injectable, Logger } from '@nestjs/common';
import { SmsService } from './sms.service';

/** Used when AT_API_KEY isn't set — logs the message instead of sending it. */
@Injectable()
export class ConsoleSmsService implements SmsService {
  private readonly logger = new Logger(ConsoleSmsService.name);

  async send(to: string, message: string): Promise<void> {
    this.logger.log(`[SMS -> ${to}] ${message}`);
  }
}
