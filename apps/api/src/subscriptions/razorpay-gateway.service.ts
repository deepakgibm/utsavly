import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

export interface GatewayOrderResult {
  gateway: 'RAZORPAY';
  gatewayMode: 'SANDBOX' | 'LIVE';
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
    );
  }

  private getKeySecret(): string {
    return (
      this.config.get<string>('RAZORPAY_KEY_SECRET') ||
      process.env.RAZORPAY_KEY_SECRET ||
      'hamarautsav_sandbox_key_secret_change_me'
    );
  }

  private getWebhookSecret(): string {
    return (
      this.config.get<string>('RAZORPAY_WEBHOOK_SECRET') ||
      process.env.RAZORPAY_WEBHOOK_SECRET ||
      'hamarautsav_sandbox_webhook_secret_change_me'
    );
  }

  isLiveApiEnabled(): boolean {
    const key = this.config.get<string>('RAZORPAY_KEY_ID') || process.env.RAZORPAY_KEY_ID || '';
    const secret =
      this.config.get<string>('RAZORPAY_KEY_SECRET') || process.env.RAZORPAY_KEY_SECRET || '';
    return Boolean(key.startsWith('rzp_live_') && secret.length >= 16);
  }

  getGatewayMode(): 'SANDBOX' | 'LIVE' {
    return this.isLiveApiEnabled() ? 'LIVE' : 'SANDBOX';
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
    const useRemoteApi =
      keyId.startsWith('rzp_') &&
      !keyId.includes('hamarautsav_sandbox') &&
      Boolean(this.config.get<string>('RAZORPAY_KEY_SECRET') || process.env.RAZORPAY_KEY_SECRET);

    if (useRemoteApi) {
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
        gatewayMode: keyId.startsWith('rzp_live_') ? 'LIVE' : 'SANDBOX',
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
      keyId,
      orderId,
      amountPaise: params.amountPaise,
      currency: params.currency,
    };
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
    if (this.getGatewayMode() !== 'SANDBOX') {
      throw new BadRequestException('Sandbox signing is disabled in live gateway mode');
    }
    return crypto
      .createHmac('sha256', this.getKeySecret())
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
  }

  signSandboxWebhook(rawPayload: string): string {
    if (this.getGatewayMode() !== 'SANDBOX') {
      throw new BadRequestException('Sandbox webhook signing is disabled in live gateway mode');
    }
    return crypto
      .createHmac('sha256', this.getWebhookSecret())
      .update(rawPayload)
      .digest('hex');
  }
}
