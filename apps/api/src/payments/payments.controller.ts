import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  RawBodyRequest,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PlatformRole } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  AdminCreateRefundDto,
  AdminGrantEntitlementDto,
  AdminUpdateAddonDto,
  AdminUpdatePricingPlanDto,
  CreatePaymentOrderDto,
  VerifyPaymentDto,
} from './dto/payments.dto';
import { PaymentsService } from './payments.service';

@ApiTags('Payments & Pricing')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get('catalog')
  @ApiOperation({ summary: 'Public versioned pricing plans, add-ons, and payment/GST config' })
  getPublicCatalog() {
    return this.payments.getPublicCatalogV2();
  }

  @Post('create-order')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create server-side Razorpay order with authoritative DB pricing' })
  createOrder(@CurrentUser() user: AuthUser, @Body() dto: CreatePaymentOrderDto) {
    return this.payments.createOrder(user, dto);
  }

  @Post('verify')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify Razorpay Checkout HMAC signature and activate entitlement' })
  verifyPayment(@CurrentUser() user: AuthUser, @Body() dto: VerifyPaymentDto) {
    return this.payments.verifyCheckoutPayment(user, dto);
  }

  @Post('sandbox/complete')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Non-production local sandbox checkout simulator (disabled in production)' })
  completeSandbox(
    @CurrentUser() user: AuthUser,
    @Body() body: { orderId: string; outcome: 'CAPTURED' | 'PENDING' | 'FAILED'; method?: string },
  ) {
    return this.payments.completeSandboxOrder(
      user,
      body.orderId,
      body.outcome || 'CAPTURED',
      body.method || 'upi',
    );
  }

  @Post('webhook')
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @ApiOperation({ summary: 'Razorpay webhook handler (raw-body HMAC verification & idempotency)' })
  handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature: string,
    @Headers('x-razorpay-event-id') eventId: string,
    @Body() payload: Record<string, any>,
  ) {
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(payload || {}));
    return this.payments.handleWebhook({
      rawBody,
      signature: signature || '',
      eventId: eventId || '',
      payload: payload || {},
    });
  }

  @Get('status/:orderId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Poll internal payment order status' })
  getOrderStatus(@CurrentUser() user: AuthUser, @Param('orderId') orderId: string) {
    return this.payments.getOrderStatus(user, orderId);
  }

  @Get('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user payment orders, invoices, and subscription history' })
  getMyHistory(@CurrentUser() user: AuthUser) {
    return this.payments.getUserPaymentHistory(user.id);
  }

  // ---------------- ADMIN ENDPOINTS ----------------

  @Get('admin/pricing')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(PlatformRole.ADMIN, PlatformRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: list all versioned pricing plans and add-ons' })
  adminListPricing() {
    return this.payments.adminListPricing();
  }

  @Patch('admin/plans/:planId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(PlatformRole.ADMIN, PlatformRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: update pricing plan price, limits, visibility, or status' })
  adminUpdatePlan(
    @CurrentUser() actor: AuthUser,
    @Param('planId') planId: string,
    @Body() dto: AdminUpdatePricingPlanDto,
  ) {
    return this.payments.adminUpdatePlan(actor, planId, dto);
  }

  @Patch('admin/addons/:addonId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(PlatformRole.ADMIN, PlatformRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: update add-on price, grant amount, or status' })
  adminUpdateAddon(
    @CurrentUser() actor: AuthUser,
    @Param('addonId') addonId: string,
    @Body() dto: AdminUpdateAddonDto,
  ) {
    return this.payments.adminUpdateAddon(actor, addonId, dto);
  }

  @Get('admin/transactions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(PlatformRole.ADMIN, PlatformRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: view transactions, webhooks, refunds, and revenue summary' })
  adminListTransactions(@Query('search') search?: string) {
    return this.payments.adminListTransactions(search);
  }

  @Post('refund')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(PlatformRole.ADMIN, PlatformRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: initiate or record an authorized refund' })
  adminRefund(@CurrentUser() actor: AuthUser, @Body() dto: AdminCreateRefundDto) {
    return this.payments.adminRefundOrder(actor, dto);
  }

  @Post('admin/grant-entitlement')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(PlatformRole.ADMIN, PlatformRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: manually grant a plan entitlement with audit trail' })
  adminGrantEntitlement(
    @CurrentUser() actor: AuthUser,
    @Body() dto: AdminGrantEntitlementDto,
  ) {
    return this.payments.adminGrantEntitlement(actor, dto);
  }
}
