import {
  Controller,
  Post,
  UseGuards,
  Request,
  UnauthorizedException,
  Body,
} from '@nestjs/common';
import { LocalAuthGuard } from './local-auth.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { Role } from '@farm/shared';
import { AuthService } from './auth.service';
import { UserService } from '../user/user.service';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private userService: UserService,
  ) {}

  @UseGuards(LocalAuthGuard)
  @Post('login')
  async login(@Request() req) {
    return this.authService.login(req.user);
  }

  @Post('claim-invite')
  async claimInvite(
    @Body()
    body: {
      phoneNumber: string;
      code: string;
      pin: string;
      confirmPin: string;
    },
  ) {
    return this.authService.claimInvite(body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.CO_OWNER)
  @Post('reset')
  async reset(@Body() body: { userId: string }) {
    return this.userService.resendInvite(body.userId);
  }

  // @UseGuards(JwtAuthGuard)
  @Post('refresh')
  async refresh(
    @Body() body: { userId: string; refreshToken: string },
    @Request() req,
  ) {
    if (!body.userId || !body.refreshToken) {
      throw new UnauthorizedException('Missing refresh data');
    }
    return this.authService.refreshTokens(
      body.userId,
      body.refreshToken,
      req.headers.authorization,
    );
  }

  @Post('logout')
  async logout(@Request() req, @Body() body: { accessToken: string }) {
    await this.authService.logout(req.user, body.accessToken);
    return { message: 'Logged out successfully' };
  }
}
