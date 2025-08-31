
import { PayPalSubscriptionService } from '@/services/PayPalSubscriptionService';
import { SubscriptionDataNormalizer, NormalizedSubscription } from './subscription-utils';

export class SmartPayPalService {
  private paypalService: PayPalSubscriptionService;

  constructor() {
    this.paypalService = new PayPalSubscriptionService();
  }

  /**
   * Intelligently gets subscription data with smart caching
   */
  async getSubscriptionWithSmartCache(
    subscriptionId: string, 
    cachedSubscription: any, 
    forceRefresh: boolean = false
  ): Promise<NormalizedSubscription | null> {
    
    // If we have fresh cached data and not forcing refresh, use it
    if (!forceRefresh && cachedSubscription && !SubscriptionDataNormalizer.isDataStale(cachedSubscription)) {
      console.log('📋 Using fresh cached subscription data');
      return {
        ...cachedSubscription,
        dataSource: 'cache'
      };
    }

    // Try to fetch fresh PayPal data
    try {
      console.log('🔄 Fetching fresh PayPal data (cache stale or force refresh)');
      const paypalData = await this.paypalService.getSubscriptionDetails(subscriptionId);
      
      if (paypalData) {
        const normalizedData = SubscriptionDataNormalizer.normalizePayPalData(paypalData, cachedSubscription);
        console.log('✅ Successfully fetched and normalized PayPal data');
        return normalizedData;
      }
    } catch (error) {
      console.error('⚠️ PayPal API call failed, falling back to cached data:', error);
    }

    // Graceful fallback to cached data if PayPal fails
    if (cachedSubscription) {
      console.log('🔄 PayPal unavailable, using cached data as fallback');
      return {
        ...cachedSubscription,
        dataSource: 'cache'
      };
    }

    console.error('❌ No PayPal data and no cached data available');
    return null;
  }

  /**
   * Background sync function (for future cron jobs)
   */
  async backgroundSyncSubscription(userId: string, subscriptionId: string): Promise<boolean> {
    try {
      const paypalData = await this.paypalService.getSubscriptionDetails(subscriptionId);
      
      if (paypalData) {
        // Get current subscription data for normalization
        const userDoc = await require('@/lib/firebase/admin').adminDb.collection('users').doc(userId).get();
        const currentSubscription = userDoc.data()?.subscription;
        
        const normalizedData = SubscriptionDataNormalizer.normalizePayPalData(paypalData, currentSubscription);
        const success = await SubscriptionDataNormalizer.updateSubscriptionSafely(userId, normalizedData);
        
        if (success) {
          console.log(`✅ Background sync completed for user ${userId}`);
          return true;
        }
      }
    } catch (error) {
      console.error(`❌ Background sync failed for user ${userId}:`, error);
    }
    
    return false;
  }
}
