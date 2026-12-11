import React from 'react';
import { Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, MapPin, Tag, User } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { THEME } from '../theme/designSystem';
import SplashLogoScreen from '../components/SplashLogoScreen';
import LoginScreen from '../screens/LoginScreen';
import OtpVerificationScreen from '../screens/OtpVerificationScreen';
import HomeScreen from '../screens/HomeScreen';
import StoreDetailsScreen from '../screens/StoreDetailsScreen';
import CustomerSettingsScreen from '../screens/CustomerSettingsScreen';
import LiveChatScreen from '../screens/LiveChatScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function HomeListTab(props: any) {
  return <HomeScreen {...props} forcedView="list" />;
}

function RadarMapTab(props: any) {
  return <HomeScreen {...props} forcedView="radar" />;
}

function DealsCatalogTab(props: any) {
  return <HomeScreen {...props} forcedView="deals" />;
}

function CustomerTabs() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 6);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: THEME.crimson,
        tabBarInactiveTintColor: THEME.muted,
        tabBarStyle: {
          backgroundColor: THEME.card,
          borderTopWidth: 1,
          borderTopColor: THEME.border,
          height: 58 + bottomPad,
          paddingTop: 6,
          paddingBottom: bottomPad,
          elevation: 10,
          shadowColor: '#000',
          shadowOpacity: 0.06,
          shadowRadius: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          fontFamily: THEME.bodyFont,
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeListTab}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={size - 1} color={color} />,
        }}
      />
      <Tab.Screen
        name="MapTab"
        component={RadarMapTab}
        options={{
          tabBarLabel: 'Map',
          tabBarIcon: ({ color, size }) => <MapPin size={size - 1} color={color} />,
        }}
      />
      <Tab.Screen
        name="DealsTab"
        component={DealsCatalogTab}
        options={{
          tabBarLabel: 'Deals',
          tabBarIcon: ({ color, size }) => <Tag size={size - 1} color={color} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={CustomerSettingsScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => <User size={size - 1} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function CustomerNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return <SplashLogoScreen title="LocalSetu" subtitle="Checking token & verifying account..." />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="OtpVerification" component={OtpVerificationScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Home" component={CustomerTabs} />
          <Stack.Screen name="StoreDetails" component={StoreDetailsScreen} />
          <Stack.Screen name="Settings" component={CustomerSettingsScreen} />
          <Stack.Screen name="Chat" component={LiveChatScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
