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
  dataSource: 'cache' | 'paypal_sync' | 'paypal';
  lastPayPalSync: string | null;
  isNativePayPal?: boolean;
}

export class SubscriptionDataNormalizer {
  /**
   * Converts PayPal API response to our normalized format
   */
  static normalizePayPalData(paypalData: any, existingSubscription?: any): NormalizedSubscription {
    console.log('🔄 Normalizing PayPal data (preserving exact dates):', paypalData);

    const billing = paypalData.billing_info || {};

    // Pass PayPal dates exactly as received - NO CONVERSIONS
    const normalizedData = {
      id: paypalData.id,
      subscriptionId: paypalData.id,
      status: paypalData.status?.toLowerCase() || 'unknown',
      planId: paypalData.plan_id || 'unknown',
      nextBillingDate: billing.next_billing_time || null, // Keep PayPal's exact format
      lastChargedAt: billing.last_payment?.time || null,   // Keep PayPal's exact format
      cancelledAt: existingSubscription?.cancelledAt || null,
      cancelReason: existingSubscription?.cancelReason || null,
      createdAt: existingSubscription?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      dataSource: 'paypal' as const,
      lastSynced: new Date().toISOString(),
      lastPayPalSync: new Date().toISOString()
    };

    console.log('📅 Normalized dates (raw from PayPal):', {
      nextBillingDate: normalizedData.nextBillingDate,
      lastChargedAt: normalizedData.lastChargedAt
    });

    return normalizedData;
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

      if (!adminDb) {
        console.error('❌ Firebase Admin DB not initialized');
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