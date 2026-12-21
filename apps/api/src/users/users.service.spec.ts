import { BadRequestException } from '@nestjs/common';
import { PlanTier } from '@prisma/client';
import { UsersService } from './users.module';

describe('UsersService Profile API tests', () => {
  const makeService = () => {
    const prisma: any = {
      user: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: 'user-1',
          email: 'host@example.com',
          fullName: 'Aarav Sharma',
          phone: '+919876543210',
          city: 'Pune',
          profileImage: null,
          authProvider: 'LOCAL',
          role: 'USER',
          planTier: PlanTier.FREE,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
        }),
        update: jest.fn().mockImplementation(async ({ where, data }) => ({
          id: where.id,
          email: 'host@example.com',
          fullName: data.fullName ?? 'Aarav Sharma',
          phone: data.phone ?? '+919876543210',
          city: data.city ?? 'Pune',
          profileImage: null,
          authProvider: 'LOCAL',
          role: 'USER',
          planTier: PlanTier.FREE,
        })),
      },
    };
    const subscriptions = {
      getUserSubscriptionSummary: jest.fn().mockResolvedValue({ tier: PlanTier.FREE, limits: {} }),
    } as any;

    return { service: new UsersService(prisma, subscriptions), prisma };
  };

  it('retrieves authenticated user profile with email, phone, and city', async () => {
    const { service, prisma } = makeService();
    const res = await service.getMyProfile('user-1');

    expect(prisma.user.findUniqueOrThrow).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'user-1' } }),
    );
    expect(res.success).toBe(true);
    expect(res.data.email).toBe('host@example.com');
    expect(res.data.phone).toBe('+919876543210');
    expect(res.data.city).toBe('Pune');
    expect(res.data.name).toBe('Aarav Sharma');
  });

  it('updates fullName, phone, and city strictly for authenticated user ID and never modifies email', async () => {
    const { service, prisma } = makeService();
    const res = await service.updateMyProfileResponse('user-1', {
      fullName: '  Aarav Mehta  ',
      phone: '+919999888877',
      city: '  Jaipur  ',
    });

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: {
          fullName: 'Aarav Mehta',
          phone: '+919999888877',
          city: 'Jaipur',
        },
      }),
    );
    expect(res.success).toBe(true);
    expect(res.message).toBe('Profile updated successfully');
    expect(res.data.name).toBe('Aarav Mehta');
    expect(res.data.city).toBe('Jaipur');
    expect(res.data.email).toBe('host@example.com');
  });

  it('rejects empty trimmed fullName, invalid phone numbers, and short city names', async () => {
    const { service } = makeService();

    await expect(service.updateProfile('user-1', { fullName: '   ' })).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.updateProfile('user-1', { phone: '123' })).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.updateProfile('user-1', { city: 'A' })).rejects.toThrow(
      BadRequestException,
    );
  });
});
