import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  BudgetServiceTier,
  DEFAULT_BUDGET_RATE_CARDS,
  ExpenseStatus,
  FinancialScope,
  PaymentMethod,
  PaymentRecordStatus,
  PaymentRecordType,
  calculateBudgetEstimate,
  computeExpenseReconciliation,
} from '@utsavly/shared';
import { BudgetService, ExpensesService } from './budget.module';
import { VendorsService } from '../vendors/vendors.module';

describe('Phase 2 Budget Calculator, Rate Cards, Shared Expenses, Payment Ledger & Multi-Function Vendors', () => {
  describe('calculateBudgetEstimate engine', () => {
    it('prevents double-counting shared event-wide packages across multiple functions and calculates contingency/tax on subtotal', () => {
      const result = calculateBudgetEstimate(
        {
          country: 'IN',
          state: 'Maharashtra',
          city: 'Mumbai',
          currency: 'INR',
          serviceTier: BudgetServiceTier.STANDARD,
          daysCount: 2,
          guestCount: 200,
          roomsCount: 10,
          nightsCount: 2,
          contingencyPercent: 10,
          taxPercent: 18,
          functions: [
            { title: 'Haldi', guestCount: 100 },
            { title: 'Sangeet', guestCount: 200 },
            { title: 'Wedding', guestCount: 250 },
          ],
        },
        DEFAULT_BUDGET_RATE_CARDS,
      );

      // Shared photography should appear ONCE (quantity = 2 daysCount), NOT 3 times for 3 functions
      const photoLines = result.lines.filter((l) => l.itemKey === 'photography_event_package');
      expect(photoLines).toHaveLength(1);
      expect(photoLines[0].quantity).toBe(2);
      expect(photoLines[0].rateSourceKind).toBe('CITY_MATCH');
      expect(photoLines[0].lineTotalTypical).toBe(2 * 95000);

      // Accommodation = 10 rooms * 2 nights = 20 room-nights at Mumbai Standard typical (11,000)
      const roomLine = result.lines.find((l) => l.itemKey === 'accommodation_rooms');
      expect(roomLine?.quantity).toBe(20);
      expect(roomLine?.lineTotalTypical).toBe(220000);

      // Tax (18%) and Contingency (10%) apply directly to base subtotal
      expect(result.contingencyAmount).toBe(Math.round(result.subtotalTypical * 10) / 100);
      expect(result.taxAmount).toBe(Math.round(result.subtotalTypical * 18) / 100);
      expect(result.totalTypical).toBe(
        Number((result.subtotalTypical + result.contingencyAmount + result.taxAmount).toFixed(2)),
      );
    });

    it('handles zero guests cleanly without NaN and flags missing city/currency rates instead of fabricating', () => {
      const zeroGuests = calculateBudgetEstimate(
        {
          country: 'IN',
          city: 'Bikaner',
          currency: 'INR',
          serviceTier: BudgetServiceTier.STANDARD,
          daysCount: 1,
          guestCount: 0,
          contingencyPercent: 10,
          taxPercent: 0,
          functions: [{ title: 'Intimate Ritual' }],
        },
        DEFAULT_BUDGET_RATE_CARDS,
      );

      expect(zeroGuests.perGuestTypical).toBeNull();
      const cateringLine = zeroGuests.lines.find((l) => l.itemKey === 'catering_plate');
      expect(cateringLine?.quantity).toBe(0);
      expect(cateringLine?.lineTotalTypical).toBe(0);
      expect(cateringLine?.rateSourceKind).toBe('NATIONAL_FALLBACK');
      expect(zeroGuests.assumptionsUsed.some((a) => a.includes('national benchmark'))).toBe(true);

      // Unsupported currency (e.g. USD without USD rate cards) returns MISSING_RATE cleanly unless overridden
      const missingCityRate = calculateBudgetEstimate(
        {
          country: 'US',
          city: 'Austin',
          currency: 'USD',
          serviceTier: BudgetServiceTier.PREMIUM,
          daysCount: 1,
          guestCount: 100,
          functions: [{ title: 'Reception' }],
          overrides: [{ itemKey: 'venue_function_rental', functionTitle: 'Reception', customUnitRate: 4500 }],
        },
        DEFAULT_BUDGET_RATE_CARDS,
      );

      const customVenue = missingCityRate.lines.find((l) => l.itemKey === 'venue_function_rental');
      expect(customVenue?.rateSourceKind).toBe('CUSTOM_OVERRIDE');
      expect(customVenue?.lineTotalTypical).toBe(4500);
      expect(missingCityRate.missingRatesCount).toBeGreaterThan(0);
    });
  });

  describe('computeExpenseReconciliation ledger math', () => {
    it('reconciles partial deposits, refunds, voided entries, overpayments, and cancelled sunk costs accurately', () => {
      const partial = computeExpenseReconciliation({
        status: ExpenseStatus.COMMITTED,
        plannedAmount: 100000,
        estimatedAmount: 100000,
        agreedAmount: 120000,
        payments: [
          { paymentType: PaymentRecordType.DEPOSIT, status: PaymentRecordStatus.RECORDED, amount: 30000 },
          { paymentType: PaymentRecordType.MILESTONE, status: PaymentRecordStatus.RECORDED, amount: 40000 },
          { paymentType: PaymentRecordType.ADJUSTMENT, status: PaymentRecordStatus.VOIDED, amount: 50000 },
          { paymentType: PaymentRecordType.REFUND, status: PaymentRecordStatus.RECORDED, amount: 10000 },
        ],
      });
      // Net paid = 30k + 40k - 10k = 60k (voided 50k excluded)
      expect(partial.committedAmount).toBe(120000);
      expect(partial.netPaid).toBe(60000);
      expect(partial.outstanding).toBe(60000);
      expect(partial.overpaidAmount).toBe(0);
      expect(partial.suggestedStatus).toBe(ExpenseStatus.PARTIALLY_PAID);

      const overpaid = computeExpenseReconciliation({
        status: ExpenseStatus.COMMITTED,
        plannedAmount: 50000,
        estimatedAmount: 50000,
        agreedAmount: 50000,
        payments: [
          { paymentType: PaymentRecordType.BALANCE, status: PaymentRecordStatus.RECORDED, amount: 55000 },
        ],
      });
      expect(overpaid.outstanding).toBe(0);
      expect(overpaid.overpaidAmount).toBe(5000);
      expect(overpaid.suggestedStatus).toBe(ExpenseStatus.PAID);

      const cancelled = computeExpenseReconciliation({
        status: ExpenseStatus.CANCELLED,
        plannedAmount: 80000,
        estimatedAmount: 80000,
        agreedAmount: 80000,
        payments: [
          { paymentType: PaymentRecordType.DEPOSIT, status: PaymentRecordStatus.RECORDED, amount: 20000 },
        ],
      });
      expect(cancelled.committedAmount).toBe(0);
      expect(cancelled.outstanding).toBe(0);
      expect(cancelled.sunkPaidOnCancelled).toBe(20000);
    });
  });

  describe('BudgetService & ExpensesService guards, rollups & feature flags', () => {
    it('blocks budget & expense operations when v2 feature flags are disabled', async () => {
      const prisma: any = {};
      const audit: any = { log: jest.fn() };
      const subs: any = { isFeatureEnabled: jest.fn().mockResolvedValue(false) };

      const budgetService = new BudgetService(prisma, audit, subs);
      const expensesService = new ExpensesService(prisma, audit, subs);

      await expect(
        budgetService.estimatePublic({ daysCount: 1, guestCount: 100 }),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        expensesService.createExpense('ev-1', 'user-1', { category: 'Venue', title: 'Hall' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects shared function allocation sums exceeding expense agreed total', async () => {
      const prisma: any = {
        eventFunction: { count: jest.fn().mockResolvedValue(2) },
      };
      const audit: any = { log: jest.fn() };
      const subs: any = { isFeatureEnabled: jest.fn().mockResolvedValue(true) };
      const expensesService = new ExpensesService(prisma, audit, subs);

      await expect(
        expensesService.createExpense('ev-1', 'user-1', {
          scope: FinancialScope.EVENT as any,
          category: 'Photography',
          title: 'Shared Photo Package',
          status: ExpenseStatus.COMMITTED as any,
          agreedAmount: 100000,
          allocations: [
            { eventFunctionId: '11111111-1111-4111-8111-111111111111', allocatedAmount: 60000 },
            { eventFunctionId: '22222222-2222-4222-8222-222222222222', allocatedAmount: 50000 },
          ],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('prevents double-counting shared event expenses and separates currencies in getBudgetSummary', async () => {
      const fn1 = '11111111-1111-4111-8111-111111111111';
      const fn2 = '22222222-2222-4222-8222-222222222222';
      const prisma: any = {
        budgetEstimate: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'est-1',
            scenarioName: 'Primary Plan',
            currency: 'INR',
            totalTypical: '500000.00',
            guestCount: 150,
          }),
        },
        expense: {
          findMany: jest.fn().mockResolvedValue([
            {
              id: 'exp-shared',
              scope: FinancialScope.EVENT,
              eventFunctionId: null,
              category: 'Photography',
              title: 'Full Wedding Photo + Video',
              status: ExpenseStatus.COMMITTED,
              currency: 'INR',
              plannedAmount: '120000.00',
              estimatedAmount: '120000.00',
              quotedAmount: '120000.00',
              agreedAmount: '120000.00',
              dueDate: null,
              allocations: [
                { eventFunctionId: fn1, allocatedAmount: '50000.00', eventFunction: { id: fn1, title: 'Haldi' } },
                { eventFunctionId: fn2, allocatedAmount: '70000.00', eventFunction: { id: fn2, title: 'Wedding' } },
              ],
              payments: [
                { paymentType: PaymentRecordType.DEPOSIT, status: PaymentRecordStatus.RECORDED, amount: '30000.00' },
              ],
            },
            {
              id: 'exp-usd',
              scope: FinancialScope.EVENT,
              eventFunctionId: null,
              category: 'Attire',
              title: 'Imported Outfits',
              status: ExpenseStatus.COMMITTED,
              currency: 'USD',
              plannedAmount: '2000.00',
              estimatedAmount: '2000.00',
              quotedAmount: null,
              agreedAmount: '2000.00',
              dueDate: null,
              allocations: [],
              payments: [],
            },
          ]),
        },
        eventFunction: {
          findMany: jest.fn().mockResolvedValue([
            { id: fn1, title: 'Haldi' },
            { id: fn2, title: 'Wedding' },
          ]),
        },
        rSVP: {
          findMany: jest.fn().mockResolvedValue([{ adultsCount: 180, childrenCount: 20 }]),
        },
        eventVendor: {
          count: jest.fn().mockResolvedValue(2),
        },
      };
      const audit: any = { log: jest.fn() };
      const subs: any = { isFeatureEnabled: jest.fn().mockResolvedValue(true) };
      const expensesService = new ExpensesService(prisma, audit, subs);

      const summary = await expensesService.getBudgetSummary('ev-1');

      // INR committed is 120,000 ONCE (never 120k + 50k + 70k, and USD 2,000 is kept separate!)
      expect(summary.primaryCurrency).toBe('INR');
      expect(summary.totalCommitted).toBe(120000);
      expect(summary.totalNetPaid).toBe(30000);
      expect(summary.totalOutstanding).toBe(90000);
      expect(summary.byCurrency).toHaveLength(2);
      expect(summary.byCurrency.find((b) => b.currency === 'USD')?.committed).toBe(2000);

      // Function breakdown shows allocated 50k + 70k cleanly
      expect(summary.functionBreakdown.find((f) => f.functionId === fn1)?.committed).toBe(50000);
      expect(summary.functionBreakdown.find((f) => f.functionId === fn2)?.committed).toBe(70000);

      // RSVP count (200) differs from estimate (150) -> non-destructive suggestion only
      expect(summary.rsvpSuggestion?.confirmedRsvpHeadcount).toBe(200);
      expect(summary.rsvpSuggestion?.currentEstimateGuestCount).toBe(150);
    });

    it('enforces same-currency payments and allows multi-function vendor links only within same event', async () => {
      const prisma: any = {
        expense: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'exp-1',
            eventId: 'ev-1',
            currency: 'INR',
            status: ExpenseStatus.COMMITTED,
            plannedAmount: '10000',
            estimatedAmount: '10000',
            quotedAmount: null,
            agreedAmount: '10000',
            payments: [],
          }),
        },
        eventVendor: {
          findFirst: jest.fn().mockResolvedValue({ id: 'v-1', eventId: 'ev-1' }),
        },
        eventFunction: {
          count: jest.fn().mockResolvedValue(1), // 2 passed -> mismatch across events!
        },
      };
      const audit: any = { log: jest.fn() };
      const subs: any = { isFeatureEnabled: jest.fn().mockResolvedValue(true) };

      const expensesService = new ExpensesService(prisma, audit, subs);
      await expect(
        expensesService.recordPayment('ev-1', 'exp-1', 'user-1', {
          paymentType: PaymentRecordType.DEPOSIT as any,
          amount: 2500,
          currency: 'USD',
          paymentDate: new Date().toISOString(),
          paymentMethod: PaymentMethod.CARD as any,
        }),
      ).rejects.toThrow(BadRequestException);

      const vendorsService = new VendorsService(prisma, audit);
      await expect(
        vendorsService.setFunctions('ev-1', 'v-1', 'user-1', [
          '11111111-1111-4111-8111-111111111111',
          '99999999-9999-4999-8999-999999999999',
        ]),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
