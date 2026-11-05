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
import { Store, ShieldCheck, Mail, Lock, Sparkles, ArrowRight, Briefcase } from 'lucide-react-native';

export default function LoginScreen({ navigation }: any) {
  const { signIn, setDemoStore } = useAuth();
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!emailOrPhone.trim()) {
      Alert.alert('Required', 'Please enter your Registered Mobile or Email');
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
          <Store color="#fb641b" size={32} />
        </View>
        <Text style={styles.brandTitle}>Dukan Bari Partner</Text>
        <Text style={styles.brandSubtitle}>
          Dukandar Desk • Hyperlocal Orders, Quotes & Radar Radar
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Merchant Desk Login</Text>
        <Text style={styles.cardSub}>
          Connect live with shoppers in your local neighborhood and win real-time reverse enquiries
        </Text>

        {/* 1-Tap Demo Logins */}
        <View style={styles.demoButtonsRow}>
          <TouchableOpacity
            style={styles.demoBtn}
            onPress={() => setDemoStore('kirana')}
          >
            <Sparkles size={14} color="#ea580c" />
            <Text style={styles.demoBtnText}>⚡ 1-Tap Demo: Gupta Kirana Store</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.demoBtn, { borderColor: '#2563eb', backgroundColor: '#eff6ff' }]}
            onPress={() => setDemoStore('services')}
          >
            <Briefcase size={14} color="#2563eb" />
            <Text style={[styles.demoBtnText, { color: '#1d4ed8' }]}>
              ⚡ 1-Tap Demo: Sharma Legal & CA
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>OR SIGN IN WITH CREDENTIALS</Text>
          <View style={styles.divider} />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Merchant Mobile or Email</Text>
          <View style={styles.inputWrapper}>
            <Mail size={16} color="#64748b" />
            <TextInput
              style={styles.input}
              placeholder="9876543210 or store@example.com"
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
              <Text style={styles.submitBtnText}>Open Merchant Desk</Text>
              <ArrowRight size={18} color="#ffffff" />
            </>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.footerNote}>
        <ShieldCheck size={16} color="#16a34a" />
        <Text style={styles.footerText}>Zero Commission • Direct UPI Payments from Customers</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'space-between',
  },
  topBanner: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#1e293b',
    borderWidth: 2,
    borderColor: '#fb641b',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#fb641b',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
  },
  brandSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: '#1e293b',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    flex: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
  },
  cardSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 16,
  },
  demoButtonsRow: {
    gap: 8,
    marginBottom: 14,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff7ed',
    borderWidth: 1.5,
    borderColor: '#ea580c',
    paddingVertical: 10,
    borderRadius: 8,
  },
  demoBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#c2410c',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 10,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#334155',
  },
  dividerText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748b',
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#cbd5e1',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#475569',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 44,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#ffffff',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fb641b',
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 8,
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
    backgroundColor: '#1e293b',
  },
  footerText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
});
