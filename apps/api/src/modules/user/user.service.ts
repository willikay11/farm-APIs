import {
  BadRequestException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto';
import { InjectModel } from '@nestjs/sequelize';
import { isWeakPin } from '@farm/shared';
import { User, UserStatus } from './entities/user.entity';
import { InviteUser } from './user.model';
import { SMS_SERVICE, SmsService } from '../sms/sms.service';

const saltOrRounds = 10;
const INVITE_CODE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_FAILED_PIN_ATTEMPTS = 5;

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User)
    private readonly userRepository: typeof User,

    @Inject(SMS_SERVICE)
    private readonly smsService: SmsService,
  ) {}

  async findOne(phoneNumber: string): Promise<User> {
    return await this.userRepository.findOne({
      where: {
        phoneNumber,
      },
    });
  }

  async findById(id: string): Promise<User> {
    return await this.userRepository.findOne({ where: { id } });
  }

  /** Owner/co-owner invites a new person by phone number. */
  async invite(invite: InviteUser, invitedBy: string): Promise<User> {
    const user = await this.userRepository.create<User>({
      name: invite.name,
      phoneNumber: invite.phoneNumber,
      role: invite.role,
      status: UserStatus.INVITED,
      createdBy: invitedBy,
    } as Partial<User>);

    await this.issueInviteCode(user);

    return user;
  }

  /** The "owner sends a new code" path — also used to unlock a locked account. */
  async resendInvite(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('No such user');

    await user.update({
      pinHash: null,
      failedPinAttempts: 0,
      status: UserStatus.INVITED,
    });

    await this.issueInviteCode(user);

    return user;
  }

  async claimInvite({
    phoneNumber,
    code,
    pin,
    confirmPin,
  }: {
    phoneNumber: string;
    code: string;
    pin: string;
    confirmPin: string;
  }): Promise<User> {
    const user = await this.findOne(phoneNumber);
    if (!user || !user.inviteCodeHash || !user.inviteCodeExpiresAt) {
      throw new UnauthorizedException('Invalid phone number or code');
    }

    if (user.inviteCodeExpiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException(
        'That code has expired — ask the owner to send a new one',
      );
    }

    const codeMatches = await bcrypt.compare(code, user.inviteCodeHash);
    if (!codeMatches) {
      throw new UnauthorizedException('Invalid phone number or code');
    }

    if (pin !== confirmPin) {
      throw new BadRequestException('PIN and confirmation do not match');
    }

    if (isWeakPin(pin)) {
      throw new BadRequestException(
        'Choose a PIN that is not all the same digit or a simple sequence',
      );
    }

    const pinHash = await bcrypt.hash(pin, saltOrRounds);

    await user.update({
      pinHash,
      status: UserStatus.ACTIVE,
      inviteCodeHash: null,
      inviteCodeExpiresAt: null,
      failedPinAttempts: 0,
    });

    return user;
  }

  /** Called by AuthService on a failed PIN check; locks the account at the cap. */
  async recordFailedPinAttempt(userId: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) return;

    const failedPinAttempts = user.failedPinAttempts + 1;
    const status =
      failedPinAttempts >= MAX_FAILED_PIN_ATTEMPTS
        ? UserStatus.LOCKED
        : user.status;

    await user.update({ failedPinAttempts, status });
  }

  async recordSuccessfulLogin(userId: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user || user.failedPinAttempts === 0) return;

    await user.update({ failedPinAttempts: 0 });
  }

  private async issueInviteCode(user: User): Promise<void> {
    const code = randomInt(100000, 1000000).toString();
    const inviteCodeHash = await bcrypt.hash(code, saltOrRounds);

    await user.update({
      inviteCodeHash,
      inviteCodeExpiresAt: new Date(Date.now() + INVITE_CODE_TTL_MS),
    });

    await this.smsService.send(
      user.phoneNumber,
      `Your Tea Farm Manager sign-in code is ${code}. It expires in 24 hours.`,
    );
  }
}
