import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import SplashLogoScreen from '../components/SplashLogoScreen';
import LoginScreen from '../screens/LoginScreen';
import OtpVerificationScreen from '../screens/OtpVerificationScreen';
import StoreDashboardScreen from '../screens/StoreDashboardScreen';
import SubscriptionGateScreen from '../screens/SubscriptionGateScreen';

const Stack = createNativeStackNavigator();

export default function StoreNavigator() {
  const { store, subscription, loading } = useAuth();

  if (loading) {
    return (
      <SplashLogoScreen
        title="LocalSetu Partner"
        subtitle="Checking token & subscription status..."
      />
    );
  }

  const hasActiveSubscription = Boolean(
    subscription &&
    subscription.is_active === true &&
    subscription.status !== 'expired' &&
    subscription.status !== 'deactivated'
  );

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!store ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="OtpVerification" component={OtpVerificationScreen} />
        </>
      ) : !hasActiveSubscription ? (
        <Stack.Screen name="SubscriptionGate" component={SubscriptionGateScreen} />
      ) : (
        <Stack.Screen name="StoreDashboard" component={StoreDashboardScreen} />
      )}
    </Stack.Navigator>
  );
}
