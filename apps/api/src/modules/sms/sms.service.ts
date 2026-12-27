export const SMS_SERVICE = 'SMS_SERVICE';

export interface SmsService {
  send(to: string, message: string): Promise<void>;
}
