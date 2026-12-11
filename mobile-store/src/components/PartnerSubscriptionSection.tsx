import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Alert,
  Linking,
  ActivityIndicator,
  Platform,
  AppState,
} from 'react-native';
import {
  Crown,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  ShieldCheck,
  X,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
  Receipt,
  Zap,
  ChevronRight,
  Smartphone,
  Landmark,
} from 'lucide-react-native';
import { PartnerSubscription } from '../context/AuthContext';
import { api } from '../lib/api';
import { useResponsive } from '../utils/responsive';
import { THEME, RADIUS } from '../theme/designSystem';

export interface PlanOption {
  id: 'monthly' | 'yearly';
  name: string;
  price: number;
  billingLabel: string;
  durationLabel: string;
  badge: string;
  recommended?: boolean;
  features: string[];
}

export interface PaymentLogItem {
  id: string;
  plan: string;
  plan_name: string;
  amount: number;
  gateway: string;
  payment_method?: string;
  event_type: string;
  status: string;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  error_description?: string | null;
  message?: string | null;
  created_at?: string;
}

export const SUBSCRIPTION_PLANS: PlanOption[] = [
  {
    id: 'monthly',
    name: 'Monthly Partner Plan',
    price: 99,
    billingLabel: '₹99 / month',
    durationLabel: '30 Days Full Studio Access',
    badge: 'STARTER MONTHLY',
    features: [
      'Live 5 km Hyperlocal Radar Visibility',
      'Unlimited Products, Prices & Offer Tags',
      'Real-Time Customer Chat & Price Quotes',
      '0% Commission on Counter & Pickup Orders',
    ],
  },
  {
    id: 'yearly',
    name: 'Annual Partner Plan',
    price: 1188,
    billingLabel: '₹1,188 / year',
    durationLabel: '365 Days Uninterrupted Access',
    badge: 'BEST VALUE • ANNUAL',
    recommended: true,
    features: [
      'All Monthly Features for Full 365 Days',
      'Verified Priority Partner Badge on Radar',
      'Instant Push Alerts for Flash Deals',
      'Priority Support & Zero Renewal Hassle',
    ],
  },
];

interface PartnerSubscriptionSectionProps {
  subscription: PartnerSubscription | null;
  onActivatePlan?: (plan: 'monthly' | 'yearly', txRef?: string) => Promise<{ error: Error | null }>;
  onSyncSubscription?: (sub: PartnerSubscription) => void;
  onRefreshSubscription?: () => Promise<void>;
  storeName?: string;
}

export default function PartnerSubscriptionSection({
  subscription,
  onSyncSubscription,
  onRefreshSubscription,
  storeName,
}: PartnerSubscriptionSectionProps) {
  const { height: windowHeight, bottomInset, isTablet, modalMaxWidth } = useResponsive();
  const [selectedPlan, setSelectedPlan] = useState<PlanOption | null>(null);
  const [creatingOrder, setCreatingOrder] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [activeOrder, setActiveOrder] = useState<{
    orderId: string;
    keyId: string;
    isSandbox: boolean;
    mode: string;
    checkoutUrl: string;
  } | null>(null);

  const [paymentLogs, setPaymentLogs] = useState<PaymentLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [gatewayMode, setGatewayMode] = useState<string>('sandbox');

  const status = subscription?.status || 'trial';
  const daysRemaining = subscription?.days_remaining ?? 7;
  const trialProgress = subscription?.is_trial
    ? Math.min(1, Math.max(0, (7 - daysRemaining) / 7))
    : 1;

  const formatDate = (iso?: string | null) => {
    if (!iso) return 'Today';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'Today';
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const loadSubscriptionAndLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await api.auth.getSubscription();
      if (res?.subscription && onSyncSubscription) {
        onSyncSubscription(res.subscription);
      }
      if (res?.razorpay_mode) {
        setGatewayMode(res.razorpay_mode);
      }
      if (Array.isArray(res?.logs)) {
        setPaymentLogs(res.logs);
      } else {
        const logRes = await api.auth.getMyPaymentLogs().catch(() => null);
        if (Array.isArray(logRes?.logs)) setPaymentLogs(logRes.logs);
      }
    } catch {
      // Keep current state
    } finally {
      setLoadingLogs(false);
    }
  }, [onSyncSubscription]);

  useEffect(() => {
    loadSubscriptionAndLogs();
  }, [loadSubscriptionAndLogs]);

  useEffect(() => {
    const handleUrl = async (event: { url: string }) => {
      if (!event?.url || !event.url.includes('razorpay-callback')) return;
      await loadSubscriptionAndLogs();
      if (onRefreshSubscription) await onRefreshSubscription();
      if (event.url.includes('status=success')) {
        setSelectedPlan(null);
        setActiveOrder(null);
        Alert.alert('Payment Verified!', 'Razorpay payment succeeded and your Partner plan is now ACTIVE.');
      } else if (event.url.includes('status=failed')) {
        Alert.alert('Payment Not Completed', 'Your Razorpay checkout did not complete. Status has been logged.');
      }
    };

    const sub = Linking.addEventListener('url', handleUrl);
    return () => sub.remove();
  }, [loadSubscriptionAndLogs, onRefreshSubscription]);

  useEffect(() => {
    if (!activeOrder?.orderId) return;
    const sub = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'active' && activeOrder?.orderId) {
        try {
          const st = await api.auth.getRazorpayOrderStatus(activeOrder.orderId);
          if (st?.subscription) {
            onSyncSubscription?.(st.subscription);
            if (st.subscription.status === 'active' && st.subscription.razorpay_order_id === activeOrder.orderId) {
              setSelectedPlan(null);
              setActiveOrder(null);
              Alert.alert('Plan Activated!', `${st.subscription.plan_name} is now ACTIVE via Razorpay.`);
            }
          }
          await loadSubscriptionAndLogs();
        } catch {}
      }
    });
    return () => sub.remove();
  }, [activeOrder, loadSubscriptionAndLogs, onSyncSubscription]);

  const handleSelectPlan = async (plan: PlanOption) => {
    setCreatingOrder(plan.id);
    try {
      const res = await api.auth.createRazorpayOrder(plan.id);
      if (!res?.success || !res?.order?.id) {
        Alert.alert('Order Error', res?.error || 'Could not initialize Razorpay order.');
        return;
      }
      setGatewayMode(res.mode || 'sandbox');
      setSelectedPlan(plan);
      setActiveOrder({
        orderId: res.order.id,
        keyId: res.key_id,
        isSandbox: Boolean(res.is_sandbox),
        mode: res.mode || 'sandbox',
        checkoutUrl: res.checkout_url,
      });
      await loadSubscriptionAndLogs();
    } catch (err: any) {
      Alert.alert('Razorpay Error', err?.message || 'Unable to create payment order.');
    } finally {
      setCreatingOrder(null);
    }
  };

  const handleOpenRazorpayCheckout = async () => {
    if (!activeOrder?.checkoutUrl) return;
    if (Platform.OS === 'web') {
      Alert.alert('Open Browser', `Checkout URL: ${activeOrder.checkoutUrl}`);
      return;
    }
    try {
      await Linking.openURL(activeOrder.checkoutUrl);
    } catch {
      Alert.alert('Browser Error', 'Could not open Razorpay Checkout page.');
    }
  };

  const handleSandboxSuccess = async () => {
    if (!activeOrder || !selectedPlan) return;
    setVerifying(true);
    try {
      const res = await api.auth.verifyRazorpayPayment({
        razorpay_order_id: activeOrder.orderId,
        plan: selectedPlan.id,
        payment_method: 'razorpay_upi',
        sandbox_simulate: true,
      });
      if (res?.success && res?.subscription) {
        onSyncSubscription?.(res.subscription);
        await loadSubscriptionAndLogs();
        setSelectedPlan(null);
        setActiveOrder(null);
        Alert.alert(
          'Razorpay Payment Verified!',
          `${res.subscription.plan_name} (₹${res.subscription.amount}) is now ACTIVE! Admin has been notified & all logs saved to DB.`
        );
      } else {
        Alert.alert('Verification Failed', res?.error || 'Could not verify Razorpay payment.');
      }
    } catch (err: any) {
      Alert.alert('Verification Error', err?.message || 'Razorpay verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleSandboxFail = async () => {
    if (!activeOrder || !selectedPlan) return;
    setVerifying(true);
    try {
      await api.auth.failRazorpayPayment({
        razorpay_order_id: activeOrder.orderId,
        plan: selectedPlan.id,
        error_code: 'PARTNER_CANCELLED_SANDBOX',
        error_description: 'Partner simulated payment failure/cancellation in app',
      });
      await loadSubscriptionAndLogs();
      Alert.alert('Failure Logged', 'Payment failure event was logged to Firebase payment_logs.');
    } catch {}
    finally {
      setVerifying(false);
    }
  };

  const handleCheckOrderStatus = async () => {
    if (!activeOrder) return;
    setVerifying(true);
    try {
      const st = await api.auth.getRazorpayOrderStatus(activeOrder.orderId);
      if (st?.subscription) onSyncSubscription?.(st.subscription);
      await loadSubscriptionAndLogs();
      if (st?.subscription?.status === 'active' && st?.subscription?.payment_status === 'done') {
        setSelectedPlan(null);
        setActiveOrder(null);
        Alert.alert('Plan Active!', `${st.subscription.plan_name} is verified and active!`);
      } else {
        Alert.alert('Order Status', `Latest Order Status: ${String(st?.latest_status || 'created').toUpperCase()}`);
      }
    } catch (err: any) {
      Alert.alert('Status Check Failed', err?.message || 'Could not check status.');
    } finally {
      setVerifying(false);
    }
  };

  const getLogBadgeStyle = (logStatus: string) => {
    const s = String(logStatus || '').toLowerCase();
    if (s === 'captured' || s === 'active' || s === 'verified' || s === 'done') {
      return { bg: THEME.emeraldSoft, text: THEME.emerald };
    }
    if (s === 'failed' || s === 'error' || s === 'deactivated') {
      return { bg: THEME.crimsonSoft, text: THEME.crimson };
    }
    return { bg: THEME.amberSoft, text: THEME.ink };
  };

  return (
    <View>
      {/* Image 2 Left: Top Balance / Active Pass Summary Card */}
      <View style={styles.balanceHeroCard}>
        <View style={styles.balanceTopRow}>
          <View>
            <Text style={styles.balanceOverline}>
              {status === 'active'
                ? 'ACTIVE SUBSCRIPTION PASS'
                : status === 'pending_activation'
                ? 'PAYMENT PENDING VERIFICATION'
                : status === 'deactivated'
                ? 'PLAN DEACTIVATED BY ADMIN'
                : status === 'expired'
                ? 'TRIAL EXPIRED'
                : '7-DAY PARTNER FREE TRIAL'}
            </Text>
            <Text style={styles.balanceAmount}>
              {status === 'active'
                ? `₹${subscription?.amount || 99}`
                : status === 'deactivated'
                ? 'Deactivated'
                : status === 'expired'
                ? '₹0 • Locked'
                : `${daysRemaining} Days Left`}
            </Text>
            <Text style={styles.balanceMeta}>
              {status === 'active'
                ? `${subscription?.plan_name} • Valid till ${formatDate(subscription?.expires_at)}`
                : status === 'deactivated'
                ? subscription?.deactivation_reason || 'Subscription deactivated by Platform Admin'
                : `Started ${formatDate(subscription?.trial_started_at)} • Ends ${formatDate(subscription?.expires_at || subscription?.trial_ends_at)}`}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadgeIcon,
              status === 'expired' || status === 'deactivated'
                ? { backgroundColor: THEME.crimsonSoft }
                : status === 'active'
                ? { backgroundColor: THEME.emeraldSoft }
                : { backgroundColor: THEME.amberSoft },
            ]}
          >
            {status === 'expired' || status === 'deactivated' ? (
              <AlertTriangle size={20} color={THEME.crimson} />
            ) : status === 'active' ? (
              <Crown size={20} color={THEME.emerald} />
            ) : (
              <Clock size={20} color={THEME.ink} />
            )}
          </View>
        </View>

        {subscription?.razorpay_payment_id ? (
          <View style={styles.rzpMetaBox}>
            <Text style={styles.rzpMetaText}>
              Pay ID: <Text style={styles.rzpMetaBold}>{subscription.razorpay_payment_id}</Text>
            </Text>
          </View>
        ) : null}

        {status !== 'active' && (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(trialProgress * 100)}%`,
                  backgroundColor: status === 'expired' ? THEME.crimson : THEME.amber,
                },
              ]}
            />
          </View>
        )}

        <TouchableOpacity
          style={styles.heroUpgradeBtn}
          onPress={() => handleSelectPlan(SUBSCRIPTION_PLANS[1])}
          disabled={!!creatingOrder}
        >
          {creatingOrder === 'yearly' ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.heroUpgradeBtnText}>
              {status === 'active' ? 'Renew Annual Pass (₹1,188)' : 'Upgrade Partner Pass Now'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Image 2 Center/Left: Select Plan Pass Cards */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Partner Plans</Text>
        <Text style={styles.gatewayChip}>
          {gatewayMode === 'sandbox' ? 'RAZORPAY SANDBOX' : 'RAZORPAY LIVE'}
        </Text>
      </View>

      {/* Plan 1: 7-Day Free Trial Card */}
      <View style={styles.trialPassCard}>
        <View style={styles.passRowTop}>
          <View>
            <Text style={styles.trialOverline}>STARTER TRIAL</Text>
            <Text style={styles.trialTitle}>7-Day Free Store Access</Text>
            <Text style={styles.trialSub}>Counted from signup date • Zero upfront fee</Text>
          </View>
          <Text style={styles.trialPrice}>₹0</Text>
        </View>
      </View>

      {/* Plan Cards 2 & 3: Monthly ₹99 & Annual ₹1,188 */}
      <View style={isTablet ? styles.plansGridTablet : undefined}>
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrentPlan = subscription?.status === 'active' && subscription?.plan === plan.id;
          const isLoadingThis = creatingOrder === plan.id;
          const isAnnual = Boolean(plan.recommended);

          return (
            <View
              key={plan.id}
              style={[
                styles.passCard,
                isAnnual ? styles.passCardDark : styles.passCardLight,
                isTablet && { flex: 1 },
              ]}
            >
              <View style={styles.passTopRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <View style={[styles.passBadge, isAnnual ? styles.passBadgeAmber : styles.passBadgeStone]}>
                    <Text style={[styles.passBadgeText, isAnnual && { color: THEME.ink }]}>
                      {plan.badge}
                    </Text>
                  </View>
                  <Text style={[styles.passName, isAnnual && { color: '#ffffff' }]}>{plan.name}</Text>
                  <Text style={[styles.passDuration, isAnnual && { color: '#C8C3B8' }]}>
                    {plan.durationLabel}
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.passPrice, isAnnual && { color: THEME.amber }]}>
                    ₹{plan.price}
                  </Text>
                  <Text style={[styles.passPeriod, isAnnual && { color: '#C8C3B8' }]}>
                    {plan.id === 'monthly' ? 'per month' : 'per year'}
                  </Text>
                </View>
              </View>

              <View style={styles.featuresList}>
                {plan.features.map((feat, idx) => (
                  <View key={idx} style={styles.featureRow}>
                    <CheckCircle2 size={14} color={isAnnual ? THEME.amber : THEME.emerald} />
                    <Text style={[styles.featureText, isAnnual && { color: '#EDEAE3' }]}>{feat}</Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.selectPlanBtn, isAnnual ? styles.selectPlanBtnCrimson : styles.selectPlanBtnDark]}
                onPress={() => handleSelectPlan(plan)}
                disabled={!!creatingOrder}
                activeOpacity={0.85}
              >
                {isLoadingThis ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <CreditCard size={15} color="#ffffff" />
                    <Text style={styles.selectPlanBtnText}>
                      {isCurrentPlan ? `Renew via Razorpay • ₹${plan.price}` : `Pay ₹${plan.price} via Razorpay`}
                    </Text>
                    <ArrowRight size={15} color="#ffffff" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </View>

      {/* Image 2 Center: Grouped Payment Methods Row List */}
      <Text style={styles.sectionTitle}>Payment Methods</Text>
      <View style={styles.methodsGroupedCard}>
        <TouchableOpacity
          style={styles.methodRow}
          onPress={() => handleSelectPlan(SUBSCRIPTION_PLANS[0])}
          disabled={!!creatingOrder}
        >
          <View style={styles.methodIconCircle}>
            <Smartphone size={17} color={THEME.ink} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.methodTitle}>Instant UPI (GPay, PhonePe, Paytm)</Text>
            <Text style={styles.methodSub}>Verify instantly with ₹99 Monthly or Annual</Text>
          </View>
          <ChevronRight size={17} color={THEME.mutedLight} />
        </TouchableOpacity>

        <View style={styles.methodDivider} />

        <TouchableOpacity
          style={styles.methodRow}
          onPress={() => handleSelectPlan(SUBSCRIPTION_PLANS[1])}
          disabled={!!creatingOrder}
        >
          <View style={styles.methodIconCircle}>
            <CreditCard size={17} color={THEME.ink} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.methodTitle}>Debit / Credit Card (Razorpay)</Text>
            <Text style={styles.methodSub}>Visa, Mastercard, RuPay supported</Text>
          </View>
          <ChevronRight size={17} color={THEME.mutedLight} />
        </TouchableOpacity>

        <View style={styles.methodDivider} />

        <TouchableOpacity
          style={styles.methodRow}
          onPress={() => handleSelectPlan(SUBSCRIPTION_PLANS[0])}
          disabled={!!creatingOrder}
        >
          <View style={styles.methodIconCircle}>
            <Landmark size={17} color={THEME.ink} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.methodTitle}>Netbanking & Corporate</Text>
            <Text style={styles.methodSub}>All Indian banks supported via Razorpay</Text>
          </View>
          <ChevronRight size={17} color={THEME.mutedLight} />
        </TouchableOpacity>
      </View>

      {/* Image 2 Left: Transactions / Razorpay DB Logs Card */}
      <View style={styles.logsCard}>
        <View style={styles.logsHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Receipt size={17} color={THEME.ink} />
            <Text style={styles.logsTitle}>Transactions ({paymentLogs.length})</Text>
          </View>
          <TouchableOpacity onPress={loadSubscriptionAndLogs} style={styles.logsRefreshBtn}>
            <RefreshCw size={13} color={THEME.crimson} />
            <Text style={styles.logsRefreshText}>{loadingLogs ? 'Syncing...' : 'See all'}</Text>
          </TouchableOpacity>
        </View>

        {paymentLogs.length === 0 ? (
          <Text style={styles.logsEmpty}>
            No Razorpay transactions yet. Orders, captures, and failures appear here in real time.
          </Text>
        ) : (
          paymentLogs.slice(0, 8).map((log, i) => {
            const pill = getLogBadgeStyle(log.status);
            return (
              <View key={log.id || i} style={[styles.logItem, i === 0 && { borderTopWidth: 0, paddingTop: 4 }]}>
                <View style={styles.logAvatar}>
                  <Receipt size={15} color={THEME.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.logEventTitle} numberOfLines={1}>
                    {log.event_type.replace(/_/g, ' ').toUpperCase()}
                  </Text>
                  <Text style={styles.logMeta} numberOfLines={1}>
                    {log.razorpay_order_id ? `${log.razorpay_order_id}` : 'Razorpay'}
                    {log.created_at ? ` • ${formatDateTime(log.created_at)}` : ''}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.logAmountText}>₹{log.amount}</Text>
                  <View style={[styles.logStatusBadge, { backgroundColor: pill.bg }]}>
                    <Text style={[styles.logStatusText, { color: pill.text }]}>
                      {String(log.status).toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* RAZORPAY CHECKOUT MODAL */}
      <Modal
        visible={!!selectedPlan && !!activeOrder}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedPlan(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              {
                maxWidth: modalMaxWidth,
                width: '100%',
                alignSelf: 'center',
                maxHeight: windowHeight * 0.9,
                paddingBottom: bottomInset + 20,
              },
            ]}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={styles.rzpHeaderIcon}>
                    <CreditCard size={18} color={THEME.amber} />
                  </View>
                  <View>
                    <Text style={styles.modalTitle}>Razorpay Checkout</Text>
                    <Text style={styles.modalSub}>{storeName || 'LocalSetu Partner'} • {selectedPlan?.name}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setSelectedPlan(null)} style={styles.closeBtn}>
                  <X size={20} color={THEME.muted} />
                </TouchableOpacity>
              </View>

              <View style={styles.amountHighlightBox}>
                <Text style={styles.amountLabel}>
                  ORDER READY ({activeOrder?.mode?.toUpperCase()})
                </Text>
                <Text style={styles.amountValue}>₹{selectedPlan?.price}</Text>
                <Text style={styles.orderIdCaption}>Order ID: {activeOrder?.orderId}</Text>
              </View>

              <TouchableOpacity
                style={styles.rzpPrimaryBtn}
                onPress={handleOpenRazorpayCheckout}
                activeOpacity={0.85}
              >
                <ExternalLink size={17} color="#ffffff" />
                <Text style={styles.rzpPrimaryBtnText}>
                  Open Razorpay Checkout (UPI / Card / Bank)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.rzpVerifyStatusBtn}
                onPress={handleCheckOrderStatus}
                disabled={verifying}
              >
                {verifying ? (
                  <ActivityIndicator size="small" color={THEME.ink} />
                ) : (
                  <>
                    <RefreshCw size={15} color={THEME.ink} />
                    <Text style={styles.rzpVerifyStatusText}>Check / Sync Payment Status</Text>
                  </>
                )}
              </TouchableOpacity>

              {activeOrder?.isSandbox && (
                <View style={styles.sandboxBox}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <Zap size={15} color={THEME.ink} />
                    <Text style={styles.sandboxTitle}>Razorpay Sandbox Simulator</Text>
                  </View>
                  <Text style={styles.sandboxDesc}>
                    Test real HMAC signature verification, auto-activation &amp; DB logging right here:
                  </Text>
                  <TouchableOpacity
                    style={styles.sandboxSuccessBtn}
                    onPress={handleSandboxSuccess}
                    disabled={verifying}
                  >
                    <ShieldCheck size={16} color="#ffffff" />
                    <Text style={styles.sandboxSuccessText}>
                      Complete Test Payment (₹{selectedPlan?.price}) &amp; Activate
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.sandboxFailBtn}
                    onPress={handleSandboxFail}
                    disabled={verifying}
                  >
                    <Text style={styles.sandboxFailText}>Log Failed / Cancelled Test Event</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  balanceHeroCard: {
    backgroundColor: THEME.card,
    borderRadius: RADIUS.xl,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  balanceTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  balanceOverline: {
    fontSize: 10.5,
    fontWeight: '800',
    color: THEME.muted,
    letterSpacing: 0.7,
  },
  balanceAmount: {
    fontFamily: THEME.displayFont,
    fontSize: 30,
    fontWeight: '700',
    color: THEME.ink,
    marginTop: 4,
  },
  balanceMeta: {
    fontSize: 12,
    color: THEME.muted,
    marginTop: 3,
  },
  statusBadgeIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rzpMetaBox: {
    backgroundColor: THEME.bg,
    borderRadius: RADIUS.md,
    padding: 9,
    marginTop: 12,
  },
  rzpMetaText: {
    fontSize: 11.5,
    color: THEME.muted,
  },
  rzpMetaBold: {
    color: THEME.ink,
    fontWeight: '700',
  },
  progressTrack: {
    height: 7,
    backgroundColor: THEME.surfaceAlt,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 14,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  heroUpgradeBtn: {
    marginTop: 14,
    backgroundColor: THEME.ink,
    borderRadius: 99,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroUpgradeBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 19,
    fontWeight: '700',
    color: THEME.ink,
    marginBottom: 10,
  },
  gatewayChip: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.ink,
    backgroundColor: THEME.amberSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 10,
  },
  trialPassCard: {
    backgroundColor: THEME.surfaceAlt,
    borderRadius: RADIUS.lg,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  passRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trialOverline: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.muted,
    letterSpacing: 0.6,
  },
  trialTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 17,
    fontWeight: '700',
    color: THEME.ink,
    marginTop: 2,
  },
  trialSub: {
    fontSize: 12,
    color: THEME.muted,
    marginTop: 2,
  },
  trialPrice: {
    fontFamily: THEME.displayFont,
    fontSize: 22,
    fontWeight: '700',
    color: THEME.ink,
  },
  plansGridTablet: {
    flexDirection: 'row',
    gap: 12,
  },
  passCard: {
    borderRadius: RADIUS.xl,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
  },
  passCardLight: {
    backgroundColor: THEME.card,
    borderColor: THEME.border,
  },
  passCardDark: {
    backgroundColor: THEME.ink,
    borderColor: THEME.ink,
  },
  passTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  passBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
    marginBottom: 6,
  },
  passBadgeStone: {
    backgroundColor: THEME.surfaceAlt,
  },
  passBadgeAmber: {
    backgroundColor: THEME.amber,
  },
  passBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.ink,
    letterSpacing: 0.5,
  },
  passName: {
    fontFamily: THEME.displayFont,
    fontSize: 19,
    fontWeight: '700',
    color: THEME.ink,
  },
  passDuration: {
    fontSize: 12,
    color: THEME.muted,
    marginTop: 2,
  },
  passPrice: {
    fontFamily: THEME.displayFont,
    fontSize: 24,
    fontWeight: '700',
    color: THEME.ink,
  },
  passPeriod: {
    fontSize: 11,
    color: THEME.muted,
  },
  featuresList: {
    gap: 7,
    marginBottom: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 12.5,
    color: THEME.inkSoft,
    flex: 1,
  },
  selectPlanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
  },
  selectPlanBtnDark: {
    backgroundColor: THEME.ink,
  },
  selectPlanBtnCrimson: {
    backgroundColor: THEME.crimson,
  },
  selectPlanBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  methodsGroupedCard: {
    backgroundColor: THEME.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  methodIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: THEME.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  methodSub: {
    fontSize: 11.5,
    color: THEME.muted,
    marginTop: 2,
  },
  methodDivider: {
    height: 1,
    backgroundColor: THEME.border,
  },
  logsCard: {
    backgroundColor: THEME.card,
    borderRadius: RADIUS.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 16,
  },
  logsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  logsTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 17,
    fontWeight: '700',
    color: THEME.ink,
  },
  logsRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  logsRefreshText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.crimson,
  },
  logsEmpty: {
    fontSize: 12.5,
    color: THEME.muted,
    lineHeight: 18,
  },
  logItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  logAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logEventTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  logMeta: {
    fontSize: 11,
    color: THEME.muted,
    marginTop: 2,
  },
  logAmountText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  logStatusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
    marginTop: 3,
  },
  logStatusText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(26,25,24,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: THEME.card,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  rzpHeaderIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 19,
    fontWeight: '700',
    color: THEME.ink,
  },
  modalSub: {
    fontSize: 12,
    color: THEME.muted,
  },
  closeBtn: {
    padding: 4,
  },
  amountHighlightBox: {
    backgroundColor: THEME.amberSoft,
    borderRadius: RADIUS.lg,
    padding: 16,
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EAD07A',
  },
  amountLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: THEME.ink,
    letterSpacing: 0.7,
  },
  amountValue: {
    fontFamily: THEME.displayFont,
    fontSize: 34,
    fontWeight: '700',
    color: THEME.ink,
    marginVertical: 4,
  },
  orderIdCaption: {
    fontSize: 11.5,
    color: THEME.muted,
    fontFamily: THEME.monoFont,
  },
  rzpPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.crimson,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    marginBottom: 10,
  },
  rzpPrimaryBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  rzpVerifyStatusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.surfaceAlt,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  rzpVerifyStatusText: {
    color: THEME.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  sandboxBox: {
    marginTop: 14,
    backgroundColor: THEME.bg,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  sandboxTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.ink,
  },
  sandboxDesc: {
    fontSize: 12,
    color: THEME.muted,
    lineHeight: 17,
    marginBottom: 10,
  },
  sandboxSuccessBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.emerald,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    marginBottom: 8,
  },
  sandboxSuccessText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  sandboxFailBtn: {
    alignItems: 'center',
    paddingVertical: 9,
  },
  sandboxFailText: {
    color: THEME.crimson,
    fontSize: 12,
    fontWeight: '700',
  },
});
