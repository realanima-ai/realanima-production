
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { SmartPayPalService } from '@/lib/smart-paypal-service';

export async function POST(request: NextRequest) {
  try {
    // Verify cron secret
    const cronSecret = request.headers.get('authorization');
    if (cronSecret !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { userId, subscriptionId } = await request.json();

    if (!userId || !subscriptionId) {
      return NextResponse.json({ error: 'Missing userId or subscriptionId' }, { status: 400 });
    }

    console.log(`🔄 Background sync requested for user ${userId}, subscription ${subscriptionId}`);

    const smartPayPalService = new SmartPayPalService();
    const success = await smartPayPalService.backgroundSyncSubscription(userId, subscriptionId);

    if (success) {
      return NextResponse.json({ 
        success: true, 
        message: 'Background sync completed successfully',
        timestamp: new Date().toISOString()
      });
    } else {
      return NextResponse.json({ 
        success: false, 
        message: 'Background sync failed'
      }, { status: 500 });
    }

  } catch (error) {
    console.error('❌ Background sync error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

// Optional: GET endpoint to check which subscriptions need syncing
export async function GET(request: NextRequest) {
  try {
    const cronSecret = request.headers.get('authorization');
    if (cronSecret !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if Firebase Admin is initialized
    if (!adminDb) {
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    // Find users with stale subscription data
    const usersSnapshot = await adminDb.collection('users')
      .where('subscription', '!=', null)
      .get();

    const staleSubscriptions: { userId: string, subscriptionId: string, lastSync: string | null }[] = [];

    usersSnapshot.forEach(doc => {
      const userData = doc.data();
      const subscription = userData.subscription;
      
      if (subscription?.subscriptionId?.startsWith('I-')) {
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        const lastSync = subscription.lastPayPalSync ? new Date(subscription.lastPayPalSync) : new Date(0);
        
        if (lastSync < sixHoursAgo) {
          staleSubscriptions.push({
            userId: doc.id,
            subscriptionId: subscription.subscriptionId,
            lastSync: subscription.lastPayPalSync
          });
        }
      }
    });

    return NextResponse.json({
      staleSubscriptions,
      count: staleSubscriptions.length,
      message: `Found ${staleSubscriptions.length} subscriptions that need syncing`
    });

  } catch (error) {
    console.error('❌ Error checking stale subscriptions:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
