import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/LoginScreen';
import OtpVerificationScreen from '../screens/OtpVerificationScreen';
import StoreDashboardScreen from '../screens/StoreDashboardScreen';

const Stack = createNativeStackNavigator();

export default function StoreNavigator() {
  const { store } = useAuth();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!store ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="OtpVerification" component={OtpVerificationScreen} />
        </>
      ) : (
        <Stack.Screen name="StoreDashboard" component={StoreDashboardScreen} />
      )}
    </Stack.Navigator>
  );
}
