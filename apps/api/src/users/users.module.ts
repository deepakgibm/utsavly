import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Patch,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

export class UpdateProfileDto {
  @IsString()
  @MinLength(2, { message: 'Full name must be at least 2 characters.' })
  @MaxLength(100, { message: 'Full name must not exceed 100 characters.' })
  @IsOptional()
  fullName?: string;

  @IsString()
  @MaxLength(20, { message: 'Phone number must not exceed 20 characters.' })
  @Matches(/^\+?[1-9]\d{6,14}$/, {
    message: 'Enter a valid phone number with country code (e.g., +919876543210).',
  })
  @IsOptional()
  phone?: string;

  @IsString()
  @MinLength(2, { message: 'City must be at least 2 characters.' })
  @MaxLength(100, { message: 'City must not exceed 100 characters.' })
  @IsOptional()
  city?: string;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  async getProfileAndLimits(userId: string) {
    const [user, subscription] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          city: true,
          profileImage: true,
          authProvider: true,
          accountStatus: true,
          role: true,
          planTier: true,
          subscriptionPlanCode: true,
          subscriptionStatus: true,
          subscriptionActivatedAt: true,
          subscriptionExpiresAt: true,
          subscriptionAutoRenew: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          createdAt: true,
        },
      }),
      this.subscriptions.getUserSubscriptionSummary(userId),
    ]);
    return {
      user: {
        ...user,
        planTier: subscription.tier,
      },
      planConfig: {
        tier: subscription.tier,
        ...subscription.limits,
      },
      subscription,
    };
  }

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        city: true,
        profileImage: true,
        authProvider: true,
        role: true,
        planTier: true,
        createdAt: true,
      },
    });
    return {
      success: true,
      data: {
        ...user,
        name: user.fullName,
      },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const data: { fullName?: string; phone?: string | null; city?: string | null } = {};

    if (dto.fullName !== undefined) {
      const trimmed = dto.fullName.trim();
      if (trimmed.length < 2) {
        throw new BadRequestException('Full name must be at least 2 characters.');
      }
      data.fullName = trimmed;
    }

    if (dto.phone !== undefined) {
      const normalized = dto.phone.replace(/[\s()-]/g, '').trim();
      if (!normalized) {
        data.phone = null;
      } else if (!/^\+?[1-9]\d{6,14}$/.test(normalized)) {
        throw new BadRequestException(
          'Enter a valid phone number with country code (e.g., +919876543210).',
        );
      } else {
        data.phone = normalized.startsWith('+') ? normalized : `+${normalized}`;
      }
    }

    if (dto.city !== undefined) {
      const trimmedCity = dto.city.trim();
      if (trimmedCity.length < 2) {
        throw new BadRequestException('City must be at least 2 characters.');
      }
      data.city = trimmedCity;
    }

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        city: true,
        profileImage: true,
        authProvider: true,
        role: true,
        planTier: true,
      },
    });
  }

  async updateMyProfileResponse(userId: string, dto: UpdateProfileDto) {
    const updated = await this.updateProfile(userId, dto);
    return {
      success: true,
      message: 'Profile updated successfully',
      data: {
        ...updated,
        name: updated.fullName,
      },
    };
  }
}

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get user profile and current plan limits' })
  me(@CurrentUser() user: AuthUser) {
    return this.usersService.getProfileAndLimits(user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update user profile' })
  update(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.id, dto);
  }
}

@ApiTags('Profile')
@Controller('profile')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProfileController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get authenticated user profile details' })
  getMe(@CurrentUser() user: AuthUser) {
    return this.usersService.getMyProfile(user.id);
  }

  @Put('me')
  @ApiOperation({ summary: 'Update authenticated user full name, phone, and city' })
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateMyProfileResponse(user.id, dto);
  }
}

@Module({
  controllers: [UsersController, ProfileController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
