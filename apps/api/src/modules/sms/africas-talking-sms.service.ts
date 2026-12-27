import { Injectable } from '@nestjs/common';
import { SmsService } from './sms.service';

// The africastalking SDK ships no types; requiring it keeps this isolated
// to this one file.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const AfricasTalking = require('africastalking');

@Injectable()
export class AfricasTalkingSmsService implements SmsService {
  private readonly sms: {
    send: (opts: Record<string, unknown>) => Promise<unknown>;
  };

  constructor() {
    const client = AfricasTalking({
      apiKey: process.env.AT_API_KEY,
      username: process.env.AT_USERNAME,
    });
    this.sms = client.SMS;
  }

  async send(to: string, message: string): Promise<void> {
    await this.sms.send({
      to: [to],
      message,
      from: process.env.AT_SENDER_ID || undefined,
    });
  }
}
