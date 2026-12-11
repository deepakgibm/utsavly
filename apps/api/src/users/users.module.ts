import { Body, Controller, Get, Injectable, Module, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';

class UpdateProfileDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @IsOptional()
  fullName?: string;

  @IsString()
  @MaxLength(20)
  @IsOptional()
  phone?: string;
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

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone?.trim() || null } : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        planTier: true,
      },
    });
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

@Module({
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
