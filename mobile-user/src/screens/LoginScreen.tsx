import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { Store, ShieldCheck, Mail, Lock, Sparkles, ArrowRight } from 'lucide-react-native';

export default function LoginScreen({ navigation }: any) {
  const { signIn, setDemoUser } = useAuth();
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!emailOrPhone.trim()) {
      Alert.alert('Required', 'Please enter your Mobile number or Email');
      return;
    }
    setLoading(true);
    const { error } = await signIn(emailOrPhone, password || 'password123');
    setLoading(false);
    if (error) {
      Alert.alert('Login Failed', error.message || 'Check your credentials or try 1-Tap Quick Demo');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBanner}>
        <View style={styles.logoBadge}>
          <Store color="#2874f0" size={32} />
        </View>
        <Text style={styles.brandTitle}>Dukan Bari</Text>
        <Text style={styles.brandSubtitle}>Customer App • Hyperlocal Radar & Instant Delivery</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Login to your Account</Text>
        <Text style={styles.cardSub}>Discover live open stores, golgappa laris, kirana & services near you</Text>

        {/* 1-Tap Demo Login Button */}
        <TouchableOpacity
          style={styles.demoBtn}
          onPress={setDemoUser}
        >
          <Sparkles size={16} color="#1e40af" />
          <Text style={styles.demoBtnText}>⚡ 1-Tap Quick Demo (Rahul Sharma - Customer)</Text>
        </TouchableOpacity>

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>OR SIGN IN WITH CREDENTIALS</Text>
          <View style={styles.divider} />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Mobile Number or Email</Text>
          <View style={styles.inputWrapper}>
            <Mail size={16} color="#64748b" />
            <TextInput
              style={styles.input}
              placeholder="9876543210 or user@example.com"
              placeholderTextColor="#94a3b8"
              value={emailOrPhone}
              onChangeText={setEmailOrPhone}
              autoCapitalize="none"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <View style={styles.inputWrapper}>
            <Lock size={16} color="#64748b" />
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#94a3b8"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <>
              <Text style={styles.submitBtnText}>Continue to Explore Stores</Text>
              <ArrowRight size={18} color="#ffffff" />
            </>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.footerNote}>
        <ShieldCheck size={16} color="#16a34a" />
        <Text style={styles.footerText}>100% Verified Local Dukandars & Direct UPI Prices</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2874f0',
    justifyContent: 'space-between',
  },
  topBanner: {
    alignItems: 'center',
    paddingVertical: 36,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
  },
  brandSubtitle: {
    fontSize: 12,
    color: '#bfdbfe',
    marginTop: 4,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    flex: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
  },
  cardSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 16,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    borderWidth: 1.5,
    borderColor: '#3b82f6',
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  demoBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1d4ed8',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 12,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  dividerText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 44,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fb641b',
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 10,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  footerText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
});
