
import { adminDb } from '@/lib/firebase/admin';

export interface NormalizedSubscription {
  subscriptionId: string;
  id: string;
  planId: string;
  paypalPlanId?: string;
  status: string;
  nextBillingDate: string | null;
  lastChargedAt: string | null;
  createdAt: string;
  updatedAt: string;
  dataSource: 'cache' | 'paypal_sync';
  lastPayPalSync: string | null;
  isNativePayPal?: boolean;
}

export class SubscriptionDataNormalizer {
  /**
   * Converts PayPal API response to our normalized format
   */
  static normalizePayPalData(paypalData: any, existingSubscription: any): NormalizedSubscription {
    return {
      subscriptionId: existingSubscription.subscriptionId || existingSubscription.id,
      id: existingSubscription.subscriptionId || existingSubscription.id,
      planId: existingSubscription.planId,
      paypalPlanId: existingSubscription.paypalPlanId,
      status: paypalData.status?.toLowerCase() || 'unknown',
      nextBillingDate: paypalData.billing_info?.next_billing_time || null,
      lastChargedAt: paypalData.billing_info?.last_payment?.time || null,
      createdAt: existingSubscription.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      dataSource: 'paypal_sync',
      lastPayPalSync: new Date().toISOString(),
      isNativePayPal: existingSubscription.isNativePayPal || false
    };
  }

  /**
   * Validates subscription data before saving to Firestore
   */
  static validateSubscriptionData(subscription: NormalizedSubscription): boolean {
    // Ensure all required fields are present and valid
    if (!subscription.subscriptionId || !subscription.planId || !subscription.status) {
      console.error('❌ Invalid subscription data: missing required fields');
      return false;
    }

    // Ensure createdAt is always a valid date string
    if (!subscription.createdAt || subscription.createdAt === 'undefined') {
      subscription.createdAt = new Date().toISOString();
    }

    // Ensure updatedAt is always a valid date string
    if (!subscription.updatedAt || subscription.updatedAt === 'undefined') {
      subscription.updatedAt = new Date().toISOString();
    }

    return true;
  }

  /**
   * Checks if cached subscription data is stale (older than 6 hours)
   */
  static isDataStale(subscription: any): boolean {
    if (!subscription || !subscription.lastPayPalSync) {
      return true; // No sync data means stale
    }

    const lastSync = new Date(subscription.lastPayPalSync);
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);

    const isSyncStale = lastSync < thirtyMinutesAgo;
    const isBillingDatePast = subscription.nextBillingDate && new Date(subscription.nextBillingDate) < new Date();

    return isSyncStale || isBillingDatePast;
  }

  /**
   * Safely updates subscription in Firestore with validation
   */
  static async updateSubscriptionSafely(userId: string, subscription: NormalizedSubscription): Promise<boolean> {
    try {
      if (!this.validateSubscriptionData(subscription)) {
        return false;
      }

      await adminDb.collection('users').doc(userId).update({
        subscription: subscription,
        lastPayPalSync: subscription.lastPayPalSync
      });

      console.log('✅ Subscription updated safely in Firestore');
      return true;
    } catch (error) {
      console.error('❌ Failed to update subscription in Firestore:', error);
      return false;
    }
  }
}
