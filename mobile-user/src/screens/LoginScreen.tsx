import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Linking,
  StatusBar,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getCrossAppWebUrl, getApkDownloadUrl, api, clearAllAppData } from '../lib/api';
import { useResponsive } from '../utils/responsive';
import { THEME } from '../theme/designSystem';
import {
  Store,
  ShieldCheck,
  Mail,
  Lock,
  Sparkles,
  ArrowRight,
  User,
  Phone,
  KeyRound,
  ArrowLeft,
  AlertTriangle,
  Download,
  ExternalLink,
  X,
  RotateCcw,
  Eye,
  EyeOff,
} from 'lucide-react-native';

export default function LoginScreen({ navigation }: any) {
  const { signIn, completeAuthSession, setDemoUser } = useAuth();
  const { height: windowHeight, topInset, bottomInset, isSmallPhone, authCardMaxWidth, scaleFont } = useResponsive();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');

  // Role mismatch detection state
  const [roleMismatch, setRoleMismatch] = useState<{
    title: string;
    message: string;
    appType: 'shopkeeper';
    webUrl: string;
    downloadUrl: string;
  } | null>(null);

  // Login & Shared state
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loading, setLoading] = useState(false);

  // Sign up state (direct registration without OTP)
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPass, setShowSignupPass] = useState(false);

  // Forgot password state (OTP verification used ONLY here)
  const [resetContact, setResetContact] = useState('');

  const showRoleMismatch = () => {
    const title = 'Shopkeeper Account Detected';
    const msg =
      'Your account is registered as a Dukandar / Shopkeeper! Please open and log in using the LocalSetu Partner App to manage your store.';
    setRoleMismatch({
      title,
      message: msg,
      appType: 'shopkeeper',
      webUrl: getCrossAppWebUrl(8082),
      downloadUrl: getApkDownloadUrl('2.shopperkipper.apk'),
    });
    Alert.alert(title, msg, [
      { text: 'Dismiss', style: 'cancel' },
      {
        text: 'Open Shopkeeper App',
        onPress: () => {
          if (Platform.OS === 'web' && typeof window !== 'undefined') {
            window.open(getCrossAppWebUrl(8082), '_blank');
          } else {
            Linking.openURL(getApkDownloadUrl('2.shopperkipper.apk')).catch(() => { });
          }
        },
      },
    ]);
  };

  const handleLogin = async () => {
    if (!emailOrPhone.trim()) {
      Alert.alert('Required', 'Please enter your Mobile number or Email');
      return;
    }
    if (!password.trim()) {
      Alert.alert('Required', 'Please enter your Password');
      return;
    }
    setLoading(true);
    setRoleMismatch(null);
    const { error } = await signIn(emailOrPhone, password);
    setLoading(false);
    if (error) {
      if (
        (error as any).code === 'ROLE_MISMATCH_DUKANDAR' ||
        error.message?.includes('Shopkeeper') ||
        error.message?.includes('Dukandar')
      ) {
        showRoleMismatch();
        return;
      }
      Alert.alert('Login Notice', error.message || 'Invalid credentials. Please verify your details.');
    }
  };

  const handleSignUp = async () => {
    if (!fullName.trim() || !signupPhone.trim()) {
      Alert.alert('Required', 'Please enter your Full Name and Mobile Number');
      return;
    }
    const cleanEmail = signupEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      Alert.alert('Email Required', 'Please enter a valid Email Address');
      return;
    }
    if (!signupPassword || signupPassword.length < 6) {
      Alert.alert('Password', 'Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    setRoleMismatch(null);
    try {
      const regRes = await api.auth.register({
        email: cleanEmail,
        phone: signupPhone.trim(),
        password: signupPassword,
        full_name: fullName.trim(),
      });
      const { error } = await completeAuthSession(regRes);
      setLoading(false);
      if (error) {
        if ((error as any).code === 'ROLE_MISMATCH_DUKANDAR') {
          showRoleMismatch();
          return;
        }
        Alert.alert('Sign Up Notice', error.message || 'Could not create customer account.');
      }
    } catch (err: any) {
      setLoading(false);
      Alert.alert('Sign Up Failed', err.message || 'Could not create account. Please try again.');
    }
  };

  const handleForgotPassword = async () => {
    if (!resetContact.trim()) {
      Alert.alert('Required', 'Please enter your registered mobile number or email');
      return;
    }
    setLoading(true);
    try {
      const res = await api.auth.sendOtp({
        contact: resetContact.trim(),
        purpose: 'forgot_password',
      });
      setLoading(false);
      navigation.navigate('OtpVerification', {
        purpose: 'forgot_password',
        contact: resetContact.trim(),
        email: res.email,
        maskedEmail: res.maskedEmail,
        challengeToken: res.challengeToken,
        deliveryMode: res.deliveryMode,
        devOtp: res.devOtp,
        previewUrl: res.previewUrl,
      });
    } catch (err: any) {
      setLoading(false);
      Alert.alert('Reset Notice', err.message || 'Could not send reset OTP. Please check your registered email or mobile.');
    }
  };

  return (
    <View style={[styles.container, { minHeight: windowHeight }]}>
      <StatusBar barStyle="light-content" backgroundColor={THEME.ink} translucent={Platform.OS === 'android'} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomInset + 28 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Brand Banner */}
          <View
            style={[
              styles.topBanner,
              {
                paddingTop: topInset + (isSmallPhone ? 12 : 20),
                paddingBottom: isSmallPhone ? 36 : 46,
              },
            ]}
          >
            <View style={styles.logoBadge}>
              <Store color={THEME.ink} size={isSmallPhone ? 28 : 32} />
            </View>
            <View style={styles.brandBadgeRow}>
              <Text style={[styles.brandTitle, { fontSize: scaleFont(26) }]}>LocalSetu</Text>
              <View style={styles.plusChip}>
                <Text style={styles.plusChipText}>CUSTOMER</Text>
              </View>
            </View>
            <Text style={styles.brandSubtitle}>
              Hyperlocal Neighborhood Radar • Direct Counter Deals & Live Chat
            </Text>
          </View>

          {/* Responsive Centered Form Card */}
          <View
            style={[
              styles.card,
              {
                maxWidth: authCardMaxWidth,
                width: '92%',
                alignSelf: 'center',
                padding: isSmallPhone ? 16 : 22,
              },
            ]}
          >
            {/* Role Mismatch Warning Banner */}
            {roleMismatch && (
              <View style={styles.roleMismatchCard}>
                <View style={styles.roleMismatchHeader}>
                  <View style={styles.roleMismatchIconBadge}>
                    <AlertTriangle color="#c2410c" size={20} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.roleMismatchTitle}>{roleMismatch.title}</Text>
                    <Text style={styles.roleMismatchBadge}>Dukandar Account Detected</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setRoleMismatch(null)}
                    style={styles.roleMismatchCloseBtn}
                    accessibilityLabel="Dismiss notice"
                  >
                    <X color="#9a3412" size={18} />
                  </TouchableOpacity>
                </View>

                <Text style={styles.roleMismatchText}>{roleMismatch.message}</Text>

                <View style={styles.roleMismatchActions}>
                  <TouchableOpacity
                    style={styles.roleMismatchPrimaryBtn}
                    onPress={() => {
                      if (Platform.OS === 'web' && typeof window !== 'undefined') {
                        window.open(roleMismatch.webUrl, '_blank');
                      } else {
                        Linking.openURL(roleMismatch.downloadUrl).catch(() => { });
                      }
                    }}
                  >
                    <Store color="#ffffff" size={16} />
                    <Text style={styles.roleMismatchPrimaryBtnText}>
                      {Platform.OS === 'web' ? 'Open Shopkeeper App (Port 8082)' : 'Open Shopkeeper App'}
                    </Text>
                    <ExternalLink color="#ffffff" size={14} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.roleMismatchSecondaryBtn}
                    onPress={() => Linking.openURL(roleMismatch.downloadUrl).catch(() => { })}
                  >
                    <Download color="#c2410c" size={15} />
                    <Text style={styles.roleMismatchSecondaryBtnText}>
                      Download Shopkeeper APK (2.shopperkipper.apk)
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Mode Switcher Tabs */}
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tabBtn, mode === 'login' && styles.tabBtnActive]}
                onPress={() => setMode('login')}
              >
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Sign In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabBtn, mode === 'signup' && styles.tabBtnActive]}
                onPress={() => setMode('signup')}
              >
                <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>Sign Up</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabBtn, mode === 'forgot' && styles.tabBtnActive]}
                onPress={() => setMode('forgot')}
              >
                <Text style={[styles.tabText, mode === 'forgot' && styles.tabTextActive]}>Forgot</Text>
              </TouchableOpacity>
            </View>

            {/* 1. LOGIN MODE (Password only - No OTP) */}
            {mode === 'login' && (
              <View>
                <Text style={[styles.cardTitle, { fontSize: scaleFont(19) }]}>Welcome Back</Text>
                <Text style={styles.cardSub}>
                  Sign in to explore live open kirana, street food, medical & service shops nearby.
                </Text>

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
                      keyboardType="email-address"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.labelNoMargin}>Password</Text>
                    <TouchableOpacity onPress={() => setMode('forgot')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Text style={styles.forgotLink}>Forgot Password?</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.inputWrapper}>
                    <Lock size={16} color="#64748b" />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your password"
                      placeholderTextColor="#94a3b8"
                      secureTextEntry={!showLoginPass}
                      value={password}
                      onChangeText={setPassword}
                    />
                    <TouchableOpacity
                      onPress={() => setShowLoginPass((v) => !v)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      {showLoginPass ? <EyeOff size={17} color="#64748b" /> : <Eye size={17} color="#64748b" />}
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleLogin}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <>
                      <Text style={styles.submitBtnText}>Sign In</Text>
                      <ArrowRight size={18} color="#ffffff" />
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.demoAccessBtn}
                  onPress={() => setDemoUser()}
                  activeOpacity={0.8}
                >
                  <Sparkles size={16} color="#2874f0" />
                  <Text style={styles.demoAccessText}>1-Tap Instant Shopper Demo</Text>
                </TouchableOpacity>

                <View style={styles.switchModeRow}>
                  <Text style={styles.switchModeText}>New to LocalSetu? </Text>
                  <TouchableOpacity onPress={() => setMode('signup')}>
                    <Text style={styles.switchModeLink}>Create Account</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* 2. SIGN UP MODE (Direct Registration - No OTP) */}
            {mode === 'signup' && (
              <View>
                <Text style={[styles.cardTitle, { fontSize: scaleFont(19) }]}>Create Customer Account</Text>
                <Text style={styles.cardSub}>
                  Join in seconds for instant hyperlocal deals, store stock updates & direct shopkeeper chat.
                </Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Full Name *</Text>
                  <View style={styles.inputWrapper}>
                    <User size={16} color="#64748b" />
                    <TextInput
                      style={styles.input}
                      placeholder="Rahul Sharma"
                      placeholderTextColor="#94a3b8"
                      value={fullName}
                      onChangeText={setFullName}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Mobile Number *</Text>
                  <View style={styles.inputWrapper}>
                    <Phone size={16} color="#64748b" />
                    <TextInput
                      style={styles.input}
                      placeholder="9876543210"
                      placeholderTextColor="#94a3b8"
                      keyboardType="phone-pad"
                      value={signupPhone}
                      onChangeText={setSignupPhone}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email Address *</Text>
                  <View style={styles.inputWrapper}>
                    <Mail size={16} color="#64748b" />
                    <TextInput
                      style={styles.input}
                      placeholder="rahul@example.com"
                      placeholderTextColor="#94a3b8"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      value={signupEmail}
                      onChangeText={setSignupEmail}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Create Password * (min 6 chars)</Text>
                  <View style={styles.inputWrapper}>
                    <Lock size={16} color="#64748b" />
                    <TextInput
                      style={styles.input}
                      placeholder="At least 6 characters"
                      placeholderTextColor="#94a3b8"
                      secureTextEntry={!showSignupPass}
                      value={signupPassword}
                      onChangeText={setSignupPassword}
                    />
                    <TouchableOpacity
                      onPress={() => setShowSignupPass((v) => !v)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      {showSignupPass ? <EyeOff size={17} color="#64748b" /> : <Eye size={17} color="#64748b" />}
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleSignUp}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <>
                      <Text style={styles.submitBtnText}>Create Customer Account</Text>
                      <ArrowRight size={18} color="#ffffff" />
                    </>
                  )}
                </TouchableOpacity>

                <View style={styles.switchModeRow}>
                  <Text style={styles.switchModeText}>Already have an account? </Text>
                  <TouchableOpacity onPress={() => setMode('login')}>
                    <Text style={styles.switchModeLink}>Sign In</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* 3. FORGOT PASSWORD MODE (OTP Verification Only Here) */}
            {mode === 'forgot' && (
              <View>
                <Text style={[styles.cardTitle, { fontSize: scaleFont(19) }]}>Reset Your Password</Text>
                <Text style={styles.cardSub}>
                  Enter your registered email or mobile number. We will send a 6-digit verification OTP to your email to reset your password.
                </Text>

                <View style={styles.otpInfoBanner}>
                  <ShieldCheck size={16} color="#1d4ed8" />
                  <Text style={styles.otpInfoText}>
                    OTP verification is used securely for password recovery.
                  </Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Registered Email or Mobile *</Text>
                  <View style={styles.inputWrapper}>
                    <KeyRound size={16} color="#64748b" />
                    <TextInput
                      style={styles.input}
                      placeholder="9876543210 or user@example.com"
                      placeholderTextColor="#94a3b8"
                      value={resetContact}
                      onChangeText={setResetContact}
                      autoCapitalize="none"
                      keyboardType="email-address"
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleForgotPassword}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <>
                      <Text style={styles.submitBtnText}>Send Reset OTP to Email</Text>
                      <ArrowRight size={18} color="#ffffff" />
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.backToLoginBtn}
                  onPress={() => setMode('login')}
                >
                  <ArrowLeft size={16} color="#2874f0" />
                  <Text style={styles.backToLoginText}>Back to Sign In</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Trust Footer */}
            <View style={styles.trustFooter}>
              <ShieldCheck size={16} color="#10b981" />
              <Text style={styles.trustText}>
                100% Verified Neighborhood Dukandars • Direct Chat & Counter Pricing
              </Text>
            </View>

            {/* Quick Reset Cache / Fresh DB Sync */}
            {/* <TouchableOpacity
              style={styles.clearCacheBtn}
              onPress={async () => {
                await clearAllAppData();
                try {
                  await api.auth.resetDatabase();
                } catch {}
                Alert.alert('App Cache Cleared', 'Device storage and backend session cache have been reset.');
              }}
            >
              <RotateCcw size={14} color="#64748b" />
              <Text style={styles.clearCacheText}>Clear App Cache & Reset Stale Data</Text>
            </TouchableOpacity> */}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  scrollContent: {
    flexGrow: 1,
  },
  topBanner: {
    backgroundColor: THEME.ink,
    alignItems: 'center',
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: THEME.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: THEME.surfaceAlt,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 5,
  },
  brandBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    fontFamily: THEME.displayFont,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  plusChip: {
    backgroundColor: THEME.amber,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  plusChipText: {
    fontSize: 10,
    fontWeight: '900',
    color: THEME.ink,
    letterSpacing: 0.6,
  },
  brandSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#D6D3CD',
    marginTop: 6,
    textAlign: 'center',
    maxWidth: 340,
  },
  card: {
    backgroundColor: THEME.card,
    marginTop: -24,
    borderRadius: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: THEME.surfaceAlt,
    borderRadius: 14,
    padding: 4,
    marginBottom: 18,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: THEME.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.muted,
  },
  tabTextActive: {
    color: THEME.crimson,
    fontWeight: '800',
  },
  cardTitle: {
    fontFamily: THEME.displayFont,
    fontWeight: '700',
    color: THEME.ink,
  },
  cardSub: {
    fontSize: 12.5,
    color: THEME.muted,
    marginTop: 4,
    marginBottom: 18,
    lineHeight: 18,
  },
  otpInfoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.amberSoft,
    borderWidth: 1,
    borderColor: '#F6DF9A',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  otpInfoText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.ink,
    lineHeight: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.inkSecondary,
    marginBottom: 6,
  },
  labelNoMargin: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.inkSecondary,
  },
  forgotLink: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.crimson,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: THEME.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    backgroundColor: THEME.bg,
    minHeight: 48,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: THEME.ink,
    fontWeight: '500',
    paddingVertical: 10,
  },
  submitBtn: {
    backgroundColor: THEME.crimson,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderRadius: 14,
    gap: 8,
    marginTop: 6,
    shadowColor: THEME.crimson,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  demoAccessBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 14,
    minHeight: 46,
    marginTop: 10,
    gap: 7,
  },
  demoAccessText: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.ink,
  },
  switchModeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
    flexWrap: 'wrap',
  },
  switchModeText: {
    fontSize: 12.5,
    color: THEME.muted,
    fontWeight: '500',
  },
  switchModeLink: {
    fontSize: 12.5,
    color: THEME.crimson,
    fontWeight: '800',
  },
  backToLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    paddingVertical: 8,
  },
  backToLoginText: {
    fontSize: 13,
    color: THEME.crimson,
    fontWeight: '700',
  },
  trustFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.emeraldSoft,
    padding: 11,
    borderRadius: 12,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#C5E6D5',
  },
  trustText: {
    flex: 1,
    fontSize: 11,
    color: '#165E3F',
    fontWeight: '700',
    lineHeight: 15,
  },
  clearCacheBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 8,
    gap: 6,
  },
  clearCacheText: {
    fontSize: 12,
    color: THEME.muted,
    fontWeight: '600',
  },
  roleMismatchCard: {
    backgroundColor: '#fff7ed',
    borderColor: '#fdba74',
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  roleMismatchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  roleMismatchIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffedd5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  roleMismatchTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#9a3412',
  },
  roleMismatchBadge: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#c2410c',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  roleMismatchCloseBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#ffedd5',
  },
  roleMismatchText: {
    fontSize: 12.5,
    color: '#431407',
    lineHeight: 18,
    fontWeight: '500',
    marginBottom: 12,
  },
  roleMismatchActions: {
    gap: 8,
  },
  roleMismatchPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ea580c',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  roleMismatchPrimaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  roleMismatchSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#ffedd5',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  roleMismatchSecondaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9a3412',
  },
});
