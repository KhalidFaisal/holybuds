import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(request) {
  if (!requireAdmin(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const activeParam = searchParams.get('active');

    const where = {};
    if (activeParam === 'true') {
      where.isActive = true;
    } else if (activeParam === 'false') {
      where.isActive = false;
    }

    const drivers = await prisma.driver.findMany({
      where,
      include: {
        _count: {
          select: { referrals: true, bonuses: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(drivers);
  } catch (error) {
    console.error('Error fetching drivers:', error);
    return NextResponse.json({ error: 'Failed to fetch drivers' }, { status: 500 });
  }
}

export async function POST(request) {
  if (!requireAdmin(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await request.json();
    const { name, phone, email, referralCode, pin } = data;

    if (!name || !referralCode) {
      return NextResponse.json({ error: 'Name and referral code are required' }, { status: 400 });
    }
    if (!phone && !email) {
      return NextResponse.json({ error: 'Either phone or email is required' }, { status: 400 });
    }

    // Check if phone, email, or referral code exists
    const conditions = [{ referralCode }];
    if (phone) conditions.push({ phone });
    if (email) conditions.push({ email });
    
    const existing = await prisma.driver.findFirst({
      where: { OR: conditions }
    });

    if (existing) {
      if (phone && existing.phone === phone) return NextResponse.json({ error: 'Phone number already exists' }, { status: 400 });
      if (email && existing.email === email) return NextResponse.json({ error: 'Email already exists' }, { status: 400 });
      if (existing.referralCode === referralCode) return NextResponse.json({ error: 'Referral code already exists' }, { status: 400 });
    }

    const driver = await prisma.driver.create({
      data: {
        name,
        phone: phone || null,
        email: email || null,
        referralCode: referralCode.toUpperCase(),
        pin: pin || '0000',
        isActive: true,
      }
    });

    return NextResponse.json(driver);
  } catch (error) {
    console.error('Error creating driver:', error);
    return NextResponse.json({ error: 'Failed to create driver' }, { status: 500 });
  }
}

export async function PATCH(request) {
  if (!requireAdmin(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await request.json();
    const { id, action, ...updateData } = data;

    if (!id) return NextResponse.json({ error: 'Driver ID required' }, { status: 400 });

    if (action === 'PAYOUT') {
      const amount = data.amount;
      if (!amount || amount <= 0) {
        return NextResponse.json({ error: 'Valid payout amount required' }, { status: 400 });
      }

      const [driver, payout] = await prisma.$transaction([
        prisma.driver.update({
          where: { id },
          data: { pendingPayout: { decrement: parseFloat(amount) } }
        }),
        prisma.driverPayout.create({
          data: {
            driverId: id,
            amount: parseFloat(amount)
          }
        })
      ]);

      return NextResponse.json(driver);
    }

    // Normal update
    // If empty string, convert to null
    if (updateData.email === '') updateData.email = null;
    if (updateData.phone === '') updateData.phone = null;

    // Ensure we don't nullify both
    if (updateData.phone === null && updateData.email === null) {
      return NextResponse.json({ error: 'Either phone or email is required' }, { status: 400 });
    }

    const driver = await prisma.driver.update({
      where: { id },
      data: updateData
    });

    return NextResponse.json(driver);
  } catch (error) {
    console.error('Error updating driver:', error);
    return NextResponse.json({ error: 'Failed to update driver' }, { status: 500 });
  }
}

export async function DELETE(request) {
  if (!requireAdmin(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'Driver ID required' }, { status: 400 });

    await prisma.$transaction(async (tx) => {
      // 1. Unassign driver from any inventory box
      await tx.inventoryBox.updateMany({
        where: { currentDriverId: id },
        data: { currentDriverId: null }
      });

      // 2. Disconnect driver from fulfilled orders (preserve order history)
      await tx.order.updateMany({
        where: { driverId: id },
        data: { driverId: null }
      });

      // 3. Disconnect driver from cash tracker entries (preserve cash accounting)
      await tx.cashTrackerEntry.updateMany({
        where: { driverId: id },
        data: { driverId: null }
      });

      // 4. Remove any box handoffs involving this driver
      await tx.handoff.deleteMany({
        where: {
          OR: [
            { fromDriverId: id },
            { toDriverId: id }
          ]
        }
      });

      // 5. Delete driver referrals, bonuses, and payouts
      await tx.driverReferral.deleteMany({
        where: { driverId: id }
      });

      await tx.driverBonus.deleteMany({
        where: { driverId: id }
      });

      await tx.driverPayout.deleteMany({
        where: { driverId: id }
      });

      // 6. Delete the driver record
      await tx.driver.delete({
        where: { id }
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting driver:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete driver' }, { status: 500 });
  }
}
