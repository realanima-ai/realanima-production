
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { PayPalSubscriptionService } from '@/services/PayPalSubscriptionService';

export async function POST(req: NextRequest) {
  try {
    console.log('🔔 PayPal webhook received');

    const webhookData = await req.json();
    const eventType = webhookData.event_type;

    console.log('📋 Webhook event type:', eventType);
    console.log('📋 Webhook data:', JSON.stringify(webhookData, null, 2));

    if (!adminDb) {
      console.error('❌ Firebase Admin DB not initialized');
      return NextResponse.json({ error: 'Database not available' }, { status: 500 });
    }

    switch (eventType) {
      case 'PAYMENT.SALE.COMPLETED':
        await handlePaymentCompleted(webhookData);
        break;

      case 'BILLING.SUBSCRIPTION.ACTIVATED':
        await handleSubscriptionActivated(webhookData);
        break;

      case 'BILLING.SUBSCRIPTION.CANCELLED':
        await handleSubscriptionCancelled(webhookData);
        break;

      case 'BILLING.SUBSCRIPTION.SUSPENDED':
        await handleSubscriptionSuspended(webhookData);
        break;

      case 'BILLING.SUBSCRIPTION.PAYMENT.FAILED':
        await handlePaymentFailed(webhookData);
        break;

      default:
        console.log('ℹ️ Unhandled webhook event:', eventType);
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    const errorDetails = error instanceof Error ? error.message + '\n' + error.stack : String(error);
    console.error('❌ PayPal webhook error:', errorDetails);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}

async function handlePaymentCompleted(webhookData: any) {
  try {
    console.log('💳 Processing payment completed');

    if (!adminDb) {
      console.error('❌ Firebase Admin DB not initialized');
      return;
    }

    // Try both possible subscription ID fields for different PayPal subscription types
    const subscriptionId = webhookData.resource?.billing_agreement_id || 
                          webhookData.resource?.subscription_id ||
                          webhookData.resource?.id;
    if (!subscriptionId) {
      console.log('⚠️ No subscription ID found in payment data');
      return;
    }

    // Find user with this subscription
    const usersSnapshot = await adminDb.collection('users')
      .where('subscription.id', '==', subscriptionId)
      .get();

    if (usersSnapshot.empty) {
      console.log('⚠️ No user found with subscription ID:', subscriptionId);
      return;
    }

    const userDoc = usersSnapshot.docs[0];
    const userId = userDoc.id;
    const userData = userDoc.data();

    // Get updated subscription details from PayPal
    const paypalService = new PayPalSubscriptionService();
    const subscriptionDetails = await paypalService.getSubscriptionDetails(subscriptionId);

    // Use PayPal's billing dates
    // ... existing code ...
    const lastChargedAt = subscriptionDetails.billing_info?.last_payment?.time || new Date().toISOString();

    console.log('🕐 Billing date from PayPal:', {
      nextBillingDate,
      lastChargedAt,
      planId: userData.subscription?.planId
    });

    // Reset credits based on plan
    let newCredits = 30; // free default
    if (userData.subscription?.planId === 'premium') {
      newCredits = 200;
    } else if (userData.subscription?.planId === 'ultimate') {
      newCredits = 500;
    }

    // Update user data
    await adminDb.collection('users').doc(userId).update({
      credits: newCredits,
      messagesLeft: newCredits,
      'subscription.lastChargedAt': lastChargedAt,
      'subscription.nextBillingDate': nextBillingDate,
      'subscription.status': 'active',
    });

    console.log('✅ Payment processed for user:', userId);

  } catch (error) {
    const errorDetails = error instanceof Error ? error.message + '\n' + error.stack : String(error);
    console.error('❌ Error processing payment completed:', errorDetails);
  }
}

async function handleSubscriptionActivated(webhookData: any) {
  try {
    console.log('🔄 Processing subscription activated');

    if (!adminDb) {
      console.error('❌ Firebase Admin DB not initialized');
      return;
    }

    const subscriptionId = webhookData.resource?.id;
    if (!subscriptionId) return;

    // Find user and update status
    const usersSnapshot = await adminDb.collection('users')
      .where('subscription.id', '==', subscriptionId)
      .get();

    if (!usersSnapshot.empty) {
      const userDoc = usersSnapshot.docs[0];
      await adminDb.collection('users').doc(userDoc.id).update({
        'subscription.status': 'active',
      });
      console.log('✅ Subscription activated for user:', userDoc.id);
    }

  } catch (error) {
    const errorDetails = error instanceof Error ? error.message + '\n' + error.stack : String(error);
    console.error('❌ Error processing subscription activated:', errorDetails);
  }
}

async function handleSubscriptionCancelled(webhookData: any) {
  try {
    console.log('❌ Processing subscription cancelled');

    if (!adminDb) {
      console.error('❌ Firebase Admin DB not initialized');
      return;
    }

    const subscriptionId = webhookData.resource?.id;
    if (!subscriptionId) return;

    // Find user and update status
    const usersSnapshot = await adminDb.collection('users')
      .where('subscription.id', '==', subscriptionId)
      .get();

    if (!usersSnapshot.empty) {
      const userDoc = usersSnapshot.docs[0];
      await adminDb.collection('users').doc(userDoc.id).update({
        'subscription.status': 'cancelled',
        'subscription.cancelledAt': new Date().toISOString(),
      });
      console.log('✅ Subscription cancelled for user:', userDoc.id);
    }

  } catch (error) {
    const errorDetails = error instanceof Error ? error.message + '\n' + error.stack : String(error);
    console.error('❌ Error processing subscription cancelled:', errorDetails);
  }
}

async function handleSubscriptionSuspended(webhookData: any) {
  try {
    console.log('⏸️ Processing subscription suspended');

    if (!adminDb) {
      console.error('❌ Firebase Admin DB not initialized');
      return;
    }

    const subscriptionId = webhookData.resource?.id;
    if (!subscriptionId) return;

    // Find user and update status
    const usersSnapshot = await adminDb.collection('users')
      .where('subscription.id', '==', subscriptionId)
      .get();

    if (!usersSnapshot.empty) {
      const userDoc = usersSnapshot.docs[0];
      await adminDb.collection('users').doc(userDoc.id).update({
        'subscription.status': 'suspended',
        'subscription.suspendedAt': new Date().toISOString(),
      });
      console.log('✅ Subscription suspended for user:', userDoc.id);
    }

  } catch (error) {
    const errorDetails = error instanceof Error ? error.message + '\n' + error.stack : String(error);
    console.error('❌ Error processing subscription suspended:', errorDetails);
  }
}

async function handlePaymentFailed(webhookData: any) {
  try {
    console.log('⚠️ Processing payment failed');

    if (!adminDb) {
      console.error('❌ Firebase Admin DB not initialized');
      return;
    }

    const subscriptionId = webhookData.resource?.billing_agreement_id;
    if (!subscriptionId) return;

    // Find user and update status
    const usersSnapshot = await adminDb.collection('users')
      .where('subscription.id', '==', subscriptionId)
      .get();

    if (!usersSnapshot.empty) {
      const userDoc = usersSnapshot.docs[0];
      await adminDb.collection('users').doc(userDoc.id).update({
        'subscription.status': 'payment_failed',
        'subscription.lastFailedAt': new Date().toISOString(),
      });
      console.log('✅ Payment failure recorded for user:', userDoc.id);
    }

  } catch (error) {
    const errorDetails = error instanceof Error ? error.message + '\n' + error.stack : String(error);
    console.error('❌ Error processing payment failed:', errorDetails);
  }
}

    // Improved fallback for nextBillingDate
    let nextBillingDate = subscriptionDetails.billing_info?.next_billing_time;
    if (!nextBillingDate) {
      const cycle = subscriptionDetails.billing_info?.cycle_executions?.[0];
      const interval = cycle?.tenure_type || 'MONTH';  // Default to MONTH for safety
      const cycles = cycle?.cycles || 1;
      const lastPaymentTime = new Date(lastChargedAt);

      if (interval === 'DAY') {
        nextBillingDate = new Date(lastPaymentTime.getTime() + 24 * 60 * 60 * 1000 * cycles).toISOString();
      } else if (interval === 'MONTH') {
        const nextMonth = new Date(lastPaymentTime);
        nextMonth.setDate(1);
        nextMonth.setMonth(nextMonth.getMonth() + cycles);
        const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate();
        nextMonth.setDate(Math.min(lastPaymentTime.getDate(), lastDay));
        nextBillingDate = nextMonth.toISOString();
      } else if (interval === 'YEAR') {
        const nextYear = new Date(lastPaymentTime);
        nextYear.setFullYear(nextYear.getFullYear() + cycles);
        nextBillingDate = nextYear.toISOString();
      } else {
        nextBillingDate = new Date(lastPaymentTime.getTime() + 24 * 60 * 60 * 1000).toISOString(); // Default fallback
      }
      console.warn(`⚠️ Using calculated fallback for nextBillingDate: ${nextBillingDate}`);
    }
