import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { PayPalSubscriptionService, SUBSCRIPTION_PLANS } from '@/services/PayPalSubscriptionService';

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 Processing recurring billing...');

    if (!adminDb) {
      console.error('❌ Firebase Admin DB not initialized');
      return NextResponse.json({ error: 'Database not available' }, { status: 500 });
    }

    const now = new Date();
    const paypalService = new PayPalSubscriptionService();
    const results: any[] = [];
    let processed = 0;

    // Find all active subscriptions that need billing
    const usersSnapshot = await adminDb.collection('users')
      .where('subscription.status', '==', 'active')
      .get();

    console.log(`📊 Found ${usersSnapshot.size} active subscriptions to check`);

    for (const userDoc of usersSnapshot.docs) {
      const userData = userDoc.data();
      const userId = userDoc.id;
      const subscription = userData.subscription;

      if (!subscription?.id || !subscription.nextBillingDate) {
        console.log(`⚠️ Skipping user ${userId} - missing subscription data`);
        continue;
      }

      const nextBillingDate = new Date(subscription.nextBillingDate);
      
      console.log(`👤 User ${userId}:`);
      console.log(`   📅 Firebase Next billing: ${nextBillingDate.toISOString()}`);
      console.log(`   🕐 Current time: ${now.toISOString()}`);
      console.log(`   🔄 Subscription ID: ${subscription.id}`);

      try {
        // ALWAYS get fresh PayPal subscription details to sync dates
        console.log(`🔄 Fetching fresh PayPal data for ${subscription.id}...`);
        const paypalDetails = await paypalService.getSubscriptionDetails(subscription.id);

          if (paypalDetails && paypalDetails.status === 'ACTIVE') {
          // Get PayPal's actual next billing time
          const paypalNextBilling = paypalDetails.billing_info?.next_billing_time;
          
          if (!paypalNextBilling) {
            console.error(`❌ No PayPal next_billing_time for subscription ${subscription.id}`);
            continue;
          }

          console.log(`📅 PayPal Next billing: ${paypalNextBilling}`);
          
          // Check if PayPal says we should bill NOW
          const paypalNextBillingDate = new Date(paypalNextBilling);
          const shouldBill = paypalNextBillingDate <= now;
          
          console.log(`   ⏰ PayPal Time diff: ${paypalNextBillingDate.getTime() - now.getTime()}ms`);
          console.log(`   💰 Should bill: ${shouldBill}`);

          // ALWAYS sync the billing date from PayPal, even if not billing yet
          if (nextBillingDate.toISOString() !== paypalNextBilling) {
            console.log(`🔄 Syncing billing date: ${nextBillingDate.toISOString()} → ${paypalNextBilling}`);
            
            await adminDb.collection('users').doc(userId).update({
              'subscription.nextBillingDate': paypalNextBilling,
              'subscription.lastPayPalSync': now.toISOString(),
            });
            
            console.log(`✅ Billing date synced for user ${userId}`);
          }

          // Only reset credits if it's actually time to bill
          if (shouldBill) {
            // Reset credits based on plan
            let newCredits = 30; // free default
            if (subscription.planId === 'premium') {
              newCredits = 200;
            } else if (subscription.planId === 'ultimate') {
              newCredits = 500;
            }

            console.log(`💰 Billing user ${userId}: Resetting to ${newCredits} credits, next billing: ${paypalNextBilling}`);

            // Calculate NEXT month's billing date (add 1 month to current PayPal date)
            const nextMonthBilling = new Date(paypalNextBilling);
            nextMonthBilling.setMonth(nextMonthBilling.getMonth() + 1);

            // Update user data - reset credits and set next month's billing
            await adminDb.collection('users').doc(userId).update({
              credits: newCredits,
              messagesLeft: newCredits,
              'subscription.lastChargedAt': now.toISOString(),
              'subscription.nextBillingDate': nextMonthBilling.toISOString(),
              'subscription.status': 'active',
            });

            results.push({
              userId,
              email: userData.email,
              action: 'credits_renewed',
              newCredits,
              nextBilling: nextMonthBilling.toISOString()
            });

            processed++;
            console.log(`✅ Renewed credits for user ${userId}: ${newCredits} credits`);
          } else {
            console.log(`⚠️ Not time to bill yet for user ${userId}`);
          }
        } else {
          console.log(`⚠️ PayPal subscription ${subscription.id} is not active`);
        }
      } catch (error) {
        console.error(`❌ Error processing billing for user ${userId}:`, error);
        results.push({
          userId,
          email: userData.email,
          action: 'error',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    // Also handle cancelled subscriptions that have reached their end date
    const cancelledSnapshot = await adminDb.collection('users')
      .where('subscription.status', '==', 'cancelled')
      .get();

    console.log(`📊 Found ${cancelledSnapshot.size} cancelled subscriptions to check`);

    for (const userDoc of cancelledSnapshot.docs) {
      const userId = userDoc.id;
      const userData = userDoc.data();
      const subscription = userData.subscription;

      if (!subscription?.nextBillingDate) {
        continue;
      }

      const endDate = new Date(subscription.nextBillingDate);

      // Check if access should end
      if (now >= endDate) {
        try {
          console.log(`⬇️ Downgrading expired cancelled subscription for user ${userId}`);

          await adminDb.collection('users').doc(userId).update({
            currentPlan: 'free',
            credits: 10, // Reset to free tier credits
            messagesLeft: 30, // Reset to free tier message limit
            'subscription.status': 'expired',
            'subscription.expiredAt': now.toISOString(),
          });

          results.push({
            userId,
            success: true,
            action: 'downgraded_expired',
          });

        } catch (error: unknown) {
          console.error(`❌ Failed to downgrade expired user ${userId}:`, error);
          results.push({
            userId,
            success: false,
            action: 'downgrade_failed',
            error: error instanceof Error ? (error as Error).message : 'Unknown error',
          });
        }
      }
    }

    console.log(`🎯 Billing processing complete. Processed: ${processed}`);

    return NextResponse.json({
      success: true,
      processed,
      results,
      timestamp: now.toISOString()
    });

  } catch (error) {
    console.error('❌ Recurring billing error:', error);
    return NextResponse.json(
      { error: 'Failed to process recurring billing' },
      { status: 500 }
    );
  }
}