import { NextRequest, NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase/admin';
// import { getUserDataAdmin } from '@/lib/firebase/admin-helpers';

// Real PayPal API integration
class PayPalSubscriptionService {
  private async getPayPalAccessToken() {
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
    const isProduction = process.env.PAYPAL_MODE === 'production';
    const baseURL = isProduction ? 'https://api.paypal.com' : 'https://api.sandbox.paypal.com';

    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    const response = await fetch(`${baseURL}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials'
    });

    if (!response.ok) {
      throw new Error('Failed to get PayPal access token');
    }

    const data = await response.json();
    return data.access_token;
  }

  async getSubscriptionDetails(subscriptionId: string) {
    try {
      console.log(`📞 Fetching real PayPal subscription details for: ${subscriptionId}`);
      const accessToken = await this.getPayPalAccessToken();
      const isProduction = process.env.PAYPAL_MODE === 'production';
      const baseURL = isProduction ? 'https://api.paypal.com' : 'https://api.sandbox.paypal.com';

      const response = await fetch(`${baseURL}/v1/billing/subscriptions/${subscriptionId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.error(`❌ PayPal API error: ${response.status} ${response.statusText}`);
        return null;
      }

      const subscriptionData = await response.json();
      console.log('📊 Real PayPal subscription data received:', {
        status: subscriptionData.status,
        next_billing_time: subscriptionData.billing_info?.next_billing_time,
        last_payment_time: subscriptionData.billing_info?.last_payment?.time
      });

      return {
        status: subscriptionData.status,
        planId: subscriptionData.plan_id,
        billing_info: {
          next_billing_time: subscriptionData.billing_info?.next_billing_time,
          last_payment: subscriptionData.billing_info?.last_payment
        }
      };
    } catch (error) {
      console.error('❌ Error fetching PayPal subscription details:', error);
      return null;
    }
  }
}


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

    // Get user's subscription data with freshest possible data
    const userRef = adminDb.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userData = userDoc.data();
    const subscriptionData = userData?.subscription; // Renamed for clarity

    console.log('📊 Fetching subscription status for user:', uid);
    console.log('📊 Current subscription data:', subscriptionData);

    console.log('📊 User data for subscription status:', {
      uid,
      currentPlan: userData?.currentPlan,
      credits: userData?.credits,
      hasPayerInfo: !!userData?.payerInfo,
      payerInfo: userData?.payerInfo,
      hasSubscription: !!subscriptionData,
      subscription: subscriptionData
    });

    // For users with premium/ultimate plans but missing subscription data, create and save a basic structure
    const shouldHaveSubscription = userData?.currentPlan && userData?.currentPlan !== 'free';
    let finalSubscription = subscriptionData;

    if (shouldHaveSubscription && !subscriptionData) {
      console.log('⚠️ User has premium plan but missing subscription data, creating and saving basic structure');
      finalSubscription = {
        status: 'active',
        planId: userData.currentPlan,
        subscriptionId: `legacy-${uid}-${userData.currentPlan}`,
        nextBillingDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
        createdAt: userData.lastUpdated || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Save the subscription data to the database
      await userRef.update({
        subscription: finalSubscription,
        lastUpdated: new Date().toISOString(),
      });

      console.log(`✅ Created subscription data for user ${uid} with plan ${userData.currentPlan}`);
    }

    // ALWAYS fetch fresh PayPal data for ANY subscription with an ID - no cached data fallback
    if (finalSubscription && finalSubscription.subscriptionId) {
      try {
        console.log('🔄 Fetching FRESH PayPal data for subscription:', finalSubscription.subscriptionId);
        const paypalService = new PayPalSubscriptionService();
        const paypalData = await paypalService.getSubscriptionDetails(finalSubscription.subscriptionId);

        if (paypalData) {
          const paypalStatus = paypalData.status?.toLowerCase() || 'unknown';
          const paypalNextBilling = paypalData.billing_info?.next_billing_time || null;
          const paypalLastPayment = paypalData.billing_info?.last_payment?.time || null;

          console.log('🔍 PayPal AUTHORITATIVE data (will override everything):', {
            subscriptionId: finalSubscription.subscriptionId,
            paypalNextBilling,
            paypalLastPayment,
            paypalStatus
          });

          // COMPLETELY REPLACE subscription object with ONLY PayPal data
          const completeSubscriptionReplacement = {
            subscriptionId: finalSubscription.subscriptionId,
            id: finalSubscription.subscriptionId,
            planId: finalSubscription.planId,
            paypalPlanId: finalSubscription.paypalPlanId,
            status: paypalStatus,
            nextBillingDate: paypalNextBilling,
            lastChargedAt: paypalLastPayment,
            createdAt: finalSubscription.createdAt,
            updatedAt: new Date().toISOString(),
            dataSource: 'paypal_authoritative',
            lastPayPalSync: new Date().toISOString(),
            isNativePayPal: finalSubscription.isNativePayPal || false
          };

          // COMPLETELY REPLACE the entire subscription object in Firebase
          const updates: any = {
            'subscription': completeSubscriptionReplacement
          };

          console.log('🔧 COMPLETELY REPLACING Firebase subscription with PayPal data:', completeSubscriptionReplacement);
          await adminDb.collection('users').doc(uid).update(updates);
          console.log('✅ Firebase COMPLETE REPLACEMENT completed');

          // Return ONLY PayPal's data - ignore any cached data
          finalSubscription = completeSubscriptionReplacement;
          console.log('✅ FORCED COMPLETE REPLACEMENT with PayPal authoritative data:', {
            paypalNextBilling,
            paypalLastPayment,
            paypalStatus,
            message: 'All Firebase cached dates have been purged and replaced'
          });
        } else {
          console.error('❌ PayPal data fetch failed - this should not happen for active subscriptions');
          // For active subscriptions, we should always be able to get PayPal data
          // If we can't, there might be a configuration issue
        }
      } catch (paypalError) {
        console.error('❌ CRITICAL: Error fetching PayPal data for active subscription:', paypalError);
        // Log this as a critical error since we should always be able to fetch PayPal data
      }
    }


    return NextResponse.json({
      currentPlan: userData?.currentPlan || 'free',
      credits: userData?.credits || 0,
      subscription: finalSubscription ? {
        status: finalSubscription.status,
        planId: finalSubscription.planId,
        subscriptionId: finalSubscription.subscriptionId || finalSubscription.id, // Ensure subscriptionId is present
        nextBillingDate: finalSubscription.nextBillingDate,
        lastChargedAt: finalSubscription.lastChargedAt,
        cancelledAt: finalSubscription.cancelledAt,
        cancelReason: finalSubscription.cancelReason,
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