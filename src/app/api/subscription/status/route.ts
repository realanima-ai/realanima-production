import { NextRequest, NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase/admin';
import { SmartPayPalService } from '@/lib/smart-paypal-service';
import { SubscriptionDataNormalizer } from '@/lib/subscription-utils';

export async function GET(request: NextRequest) {
  try {
    // Check if Firebase Admin is initialized
    if (!adminAuth || !adminDb) {
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await adminAuth.verifyIdToken(token);
    const uid = decodedToken.uid;

    // Check for force refresh parameter
    const url = new URL(request.url);
    const forceRefresh = url.searchParams.get('force') === 'true' || 
                        url.searchParams.get('refresh_paypal') === 'true' ||
                        url.searchParams.get('force_paypal') === 'true';

    // Get user's subscription data
    const userRef = adminDb.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userData = userDoc.data();
    const cachedSubscription = userData?.subscription;

    console.log('📊 Processing subscription status for user:', uid);
    console.log('🔍 Force refresh requested:', forceRefresh);
    console.log('💾 Has cached subscription:', !!cachedSubscription);

    // For users with premium/ultimate plans but missing subscription data, create basic structure
    const shouldHaveSubscription = userData?.currentPlan && userData?.currentPlan !== 'free';
    let finalSubscription = cachedSubscription;

    if (shouldHaveSubscription && !cachedSubscription) {
      console.log('⚠️ User has premium plan but missing subscription data, creating basic structure');
      finalSubscription = {
        status: 'active',
        planId: userData.currentPlan,
        subscriptionId: `legacy-${uid}-${userData.currentPlan}`,
        nextBillingDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: userData.lastUpdated || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        dataSource: 'cache',
        lastPayPalSync: null
      };

      // Save the basic subscription structure
      await userRef.update({
        subscription: finalSubscription,
        lastUpdated: new Date().toISOString(),
      });

      console.log(`✅ Created basic subscription data for user ${uid}`);
    }

    // Smart PayPal integration - always force refresh for real PayPal subscriptions
    const actualSubscriptionId = finalSubscription?.subscriptionId || finalSubscription?.id;
    if (finalSubscription && actualSubscriptionId && actualSubscriptionId.startsWith('I-')) {
      // Always force fresh data from PayPal for real subscription IDs
      console.log('🔄 Forcing fresh PayPal data fetch for subscription:', actualSubscriptionId);
      const smartPayPalService = new SmartPayPalService();

      try {
        const updatedSubscription = await smartPayPalService.getSubscriptionWithSmartCache(
          actualSubscriptionId,
          finalSubscription,
          true // Always force refresh for billing management
        );

        if (updatedSubscription) {
          // Only update database if we got fresh PayPal data
          if (updatedSubscription.dataSource === 'paypal_sync') {
            const updateSuccess = await SubscriptionDataNormalizer.updateSubscriptionSafely(uid, updatedSubscription);
            if (updateSuccess) {
              console.log('💡 Smart sync: Updated subscription with fresh PayPal data');
              finalSubscription = updatedSubscription;
            }
          } else {
            console.log('⚡ Smart cache: Using fresh cached data (no PayPal call needed)');
            finalSubscription = updatedSubscription;
          }
        }
      } catch (error) {
        console.error('⚠️ Smart PayPal sync failed, using cached data:', error);
        // Continue with cached data - graceful degradation
      }
    } else if (finalSubscription && actualSubscriptionId) {
      console.log('📝 Legacy subscription detected, using cached data only');
    }

    // Return clean response
    return NextResponse.json({
      currentPlan: userData?.currentPlan || 'free',
      credits: userData?.credits || 0,
      subscription: finalSubscription ? {
        status: finalSubscription.status,
        planId: finalSubscription.planId,
        subscriptionId: finalSubscription.subscriptionId || finalSubscription.id,
        nextBillingDate: finalSubscription.nextBillingDate,
        lastChargedAt: finalSubscription.lastChargedAt,
        cancelledAt: finalSubscription.cancelledAt,
        cancelReason: finalSubscription.cancelReason,
        dataSource: finalSubscription.dataSource || 'cache'
      } : null
    });

  } catch (error) {
    console.error('❌ Get subscription status error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}