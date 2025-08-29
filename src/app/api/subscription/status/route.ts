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
        const paypalDetails = await paypalService.getSubscriptionDetails(finalSubscription.subscriptionId);

        if (paypalDetails && paypalDetails.billing_info) {
          // ONLY trust PayPal's billing dates - overwrite everything
          const paypalNextBilling = paypalDetails.billing_info.next_billing_time;
          const paypalLastPayment = paypalDetails.billing_info.last_payment?.time;
          const paypalStatus = paypalDetails.status?.toLowerCase();

          console.log('📅 OVERWRITING with PayPal billing dates:', {
            paypalNextBilling,
            paypalLastPayment,
            paypalStatus
          });

          // FORCE COMPLETE OVERWRITE of Firebase with PayPal's authoritative data
          const updates: any = {
            'subscription.status': paypalStatus,
            'subscription.nextBillingDate': paypalNextBilling,
            'subscription.lastChargedAt': paypalLastPayment,
            'subscription.updatedAt': new Date().toISOString(),
            'subscription.dataSource': 'paypal_live',
            'subscription.lastPayPalSync': new Date().toISOString()
          };

          console.log('🔧 FORCING Firebase update with PayPal data:', updates);
          await adminDb.collection('users').doc(uid).update(updates);
          console.log('✅ Firebase FORCE UPDATE completed');

          // Return ONLY PayPal's data - completely override cached data
          finalSubscription = {
            subscriptionId: finalSubscription.subscriptionId,
            planId: finalSubscription.planId,
            status: paypalStatus,
            nextBillingDate: paypalNextBilling,
            lastChargedAt: paypalLastPayment,
            createdAt: finalSubscription.createdAt,
            updatedAt: new Date().toISOString(),
            dataSource: 'paypal_live'
          };

          console.log('✅ FORCED update with PayPal authoritative data:', {
            nextBillingDate: paypalNextBilling,
            lastChargedAt: paypalLastPayment,
            status: paypalStatus
          });
        } else {
          console.error('❌ PayPal API returned invalid billing info - subscription may be invalid');
          // If PayPal doesn't have billing info, the subscription might be cancelled or invalid
          finalSubscription.status = 'error';
        }
      } catch (error) {
        console.error('❌ CRITICAL: Failed to fetch PayPal data for active subscription:', error);
        // For active subscriptions, we must have PayPal data - mark as error if we can't get it
        finalSubscription.status = 'error';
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