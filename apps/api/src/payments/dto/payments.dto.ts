import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class CreatePaymentOrderDto {
  @IsIn(['PLAN', 'ADDON'])
  itemType: 'PLAN' | 'ADDON' = 'PLAN';

  @IsOptional()
  @IsString()
  planCode?: string;

  @IsOptional()
  @IsString()
  addonCode?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  quantity?: number;

  @IsOptional()
  @IsString()
  billingName?: string;

  @IsOptional()
  @IsString()
  billingEmail?: string;

  @IsOptional()
  @IsString()
  billingPhone?: string;

  @IsOptional()
  @IsString()
  billingAddress?: string;

  @IsOptional()
  @IsString()
  gstin?: string;
}

export class VerifyPaymentDto {
  @IsUUID()
  orderId!: string;

  @IsString()
  @IsNotEmpty()
  razorpay_order_id!: string;

  @IsString()
  @IsNotEmpty()
  razorpay_payment_id!: string;

  @IsString()
  @IsNotEmpty()
  razorpay_signature!: string;
}

export class AdminCreateRefundDto {
  @IsUUID()
  orderId!: string;

  @IsOptional()
  @IsInt()
  @Min(100)
  amountPaise?: number;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsBoolean()
  suspendSubscription?: boolean;
}

export class AdminUpdatePricingPlanDto {
  @IsOptional()
  @IsString()
  displayName?: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  priceInr?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxActiveEvents?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxHouseholdsPerEvent?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxCollaborators?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxMediaStorageMb?: number;

  @IsOptional()
  @IsBoolean()
  allowPremiumThemes?: boolean;

  @IsOptional()
  @IsBoolean()
  allowCustomSlug?: boolean;

  @IsOptional()
  @IsBoolean()
  allowAdvancedReports?: boolean;

  @IsOptional()
  @IsBoolean()
  allowCustomBranding?: boolean;

  @IsOptional()
  @IsBoolean()
  isRecommended?: boolean;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];
}

export class AdminUpdateAddonDto {
  @IsOptional()
  @IsString()
  displayName?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  priceInr?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  grantAmount?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class AdminGrantEntitlementDto {
  @IsUUID()
  userId!: string;

  @IsString()
  @IsNotEmpty()
  planCode!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1095)
  validityDays?: number;

  @IsOptional()
  @IsString()
  note?: string;
}
