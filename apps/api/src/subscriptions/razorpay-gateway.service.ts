import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

export type RazorpayCheckoutFlow = 'RAZORPAY_CHECKOUT' | 'SIMULATED_SANDBOX';

export interface GatewayOrderResult {
  gateway: 'RAZORPAY';
  gatewayMode: 'SANDBOX' | 'LIVE';
  checkoutFlow: RazorpayCheckoutFlow;
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
}

@Injectable()
export class RazorpayGatewayService {
  private readonly logger = new Logger(RazorpayGatewayService.name);

  constructor(private readonly config: ConfigService) {}

  getKeyId(): string {
    return (
      this.config.get<string>('RAZORPAY_KEY_ID') ||
      process.env.RAZORPAY_KEY_ID ||
      'rzp_test_hamarautsav_sandbox'
    ).trim();
  }

  private getKeySecret(): string {
    return (
      this.config.get<string>('RAZORPAY_KEY_SECRET') ||
      process.env.RAZORPAY_KEY_SECRET ||
      'hamarautsav_sandbox_key_secret_change_me'
    ).trim();
  }

  private getWebhookSecret(): string {
    return (
      this.config.get<string>('RAZORPAY_WEBHOOK_SECRET') ||
      process.env.RAZORPAY_WEBHOOK_SECRET ||
      'hamarautsav_sandbox_webhook_secret_change_me'
    ).trim();
  }

  hasRealKeys(): boolean {
    const keyId = this.getKeyId();
    const rawSecret = (
      this.config.get<string>('RAZORPAY_KEY_SECRET') ||
      process.env.RAZORPAY_KEY_SECRET ||
      ''
    ).trim();
    return Boolean(
      (keyId.startsWith('rzp_test_') || keyId.startsWith('rzp_live_')) &&
        !keyId.includes('hamarautsav_sandbox') &&
        rawSecret.length >= 8 &&
        !rawSecret.includes('change_me'),
    );
  }

  hasCustomWebhookSecret(): boolean {
    const raw = (
      this.config.get<string>('RAZORPAY_WEBHOOK_SECRET') ||
      process.env.RAZORPAY_WEBHOOK_SECRET ||
      ''
    ).trim();
    return raw.length >= 8 && !raw.includes('change_me');
  }

  isLiveApiEnabled(): boolean {
    return this.hasRealKeys() && this.getKeyId().startsWith('rzp_live_');
  }

  getGatewayMode(): 'SANDBOX' | 'LIVE' {
    return this.isLiveApiEnabled() ? 'LIVE' : 'SANDBOX';
  }

  getCheckoutFlow(): RazorpayCheckoutFlow {
    return this.hasRealKeys() ? 'RAZORPAY_CHECKOUT' : 'SIMULATED_SANDBOX';
  }

  getMaskedKeyId(): string {
    const keyId = this.getKeyId();
    if (!this.hasRealKeys()) return 'Offline Sandbox (no key configured)';
    if (keyId.length <= 14) return `${keyId.slice(0, 9)}****`;
    return `${keyId.slice(0, 12)}****${keyId.slice(-4)}`;
  }

  async createOrder(params: {
    amountPaise: number;
    currency: string;
    receipt: string;
    notes?: Record<string, string>;
  }): Promise<GatewayOrderResult> {
    if (params.amountPaise <= 0 || !Number.isInteger(params.amountPaise)) {
      throw new BadRequestException('Order amount in paise must be a positive integer');
    }

    const keyId = this.getKeyId();
    const keySecret = this.getKeySecret();

    if (this.hasRealKeys()) {
      const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${basicAuth}`,
        },
        body: JSON.stringify({
          amount: params.amountPaise,
          currency: params.currency,
          receipt: params.receipt.slice(0, 40),
          notes: params.notes || {},
        }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        this.logger.warn(`Razorpay order API failed (${res.status}): ${errBody}`);
        throw new BadRequestException('Unable to initialize payment gateway order');
      }
      const orderJson = (await res.json()) as { id: string; amount: number; currency: string };
      return {
        gateway: 'RAZORPAY',
        gatewayMode: this.getGatewayMode(),
        checkoutFlow: 'RAZORPAY_CHECKOUT',
        keyId,
        orderId: orderJson.id,
        amountPaise: orderJson.amount,
        currency: orderJson.currency,
      };
    }

    // Deterministic Razorpay-compatible local sandbox order (no remote credentials stored in repo)
    const orderId = `order_sbx_${crypto.randomBytes(8).toString('hex')}`;
    return {
      gateway: 'RAZORPAY',
      gatewayMode: 'SANDBOX',
      checkoutFlow: 'SIMULATED_SANDBOX',
      keyId,
      orderId,
      amountPaise: params.amountPaise,
      currency: params.currency,
    };
  }

  async createRefund(params: {
    paymentId: string;
    amountPaise: number;
    notes?: Record<string, string>;
  }): Promise<{ refundId: string; status: string } | null> {
    if (!this.hasRealKeys()) return null;
    const keyId = this.getKeyId();
    const keySecret = this.getKeySecret();
    const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(params.paymentId)}/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${basicAuth}`,
      },
      body: JSON.stringify({
        amount: params.amountPaise,
        notes: params.notes || {},
      }),
    });
    if (!res.ok) {
      const errBody = await res.text();
      this.logger.warn(`Razorpay refund API failed (${res.status}): ${errBody}`);
      throw new BadRequestException('Razorpay refund request failed');
    }
    const data = (await res.json()) as { id: string; status?: string };
    return { refundId: data.id, status: data.status || 'processed' };
  }

  /**
   * Verifies Razorpay Checkout callback signature: HMAC-SHA256(orderId + "|" + paymentId, keySecret)
   */
  verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
    if (!orderId || !paymentId || !signature) return false;
    const expected = crypto
      .createHmac('sha256', this.getKeySecret())
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signature.trim(), 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  /**
   * Verifies Razorpay webhook X-Razorpay-Signature header over raw wire bytes.
   */
  verifyWebhookSignature(rawBody: Buffer | string, signatureHeader?: string): boolean {
    if (!signatureHeader || !rawBody) return false;
    const expected = crypto
      .createHmac('sha256', this.getWebhookSecret())
      .update(rawBody)
      .digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signatureHeader.trim(), 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  /**
   * Sandbox-only helper: signs a realistic checkout or webhook payload using the server's HMAC key
   * so tests and staging admins can exercise valid signatures, failures, and replay protection
   * without trusting unsigned client requests.
   */
  signSandboxCheckout(orderId: string, paymentId: string): string {
    if (this.getCheckoutFlow() !== 'SIMULATED_SANDBOX') {
      throw new BadRequestException('Sandbox signing is disabled when real Razorpay keys are configured');
    }
    return crypto
      .createHmac('sha256', this.getKeySecret())
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
  }

  signSandboxWebhook(rawPayload: string): string {
    if (this.getCheckoutFlow() !== 'SIMULATED_SANDBOX') {
      throw new BadRequestException('Sandbox webhook signing is disabled when real Razorpay keys are configured');
    }
    return crypto
      .createHmac('sha256', this.getWebhookSecret())
      .update(rawPayload)
      .digest('hex');
  }
}
