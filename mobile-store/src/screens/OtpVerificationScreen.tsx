import React, { useState, useEffect, useRef } from 'react';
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
  StatusBar,
  Linking,
} from 'react-native';
import {
  ShieldCheck,
  Mail,
  Lock,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Eye,
  EyeOff,
} from 'lucide-react-native';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useResponsive } from '../utils/responsive';
import { THEME } from '../theme/designSystem';

export default function OtpVerificationScreen({ route, navigation }: any) {
  const { signIn } = useAuth();
  const { height: windowHeight, topInset, bottomInset, isSmallPhone, authCardMaxWidth, scaleFont } = useResponsive();
  const params = route?.params || {};
  const contact: string = params.contact || params.email || '';
  const targetEmail: string = params.email || contact;
  const maskedEmail: string = params.maskedEmail || targetEmail;

  const [challengeToken, setChallengeToken] = useState<string>(params.challengeToken || '');
  const [deliveryMode, setDeliveryMode] = useState<string>(params.deliveryMode || 'smtp');
  const [devOtp, setDevOtp] = useState<string | undefined>(params.devOtp);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(params.previewUrl);

  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(60);

  const otpInputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleResendOtp = async () => {
    if (countdown > 0 || resending) return;
    setResending(true);
    try {
      const res = await api.auth.sendOtp({
        email: targetEmail.includes('@') ? targetEmail : undefined,
        contact,
        purpose: 'forgot_password',
      });
      setChallengeToken(res.challengeToken || '');
      setDeliveryMode(res.deliveryMode || 'smtp');
      setDevOtp(res.devOtp);
      setPreviewUrl(res.previewUrl);
      setCountdown(60);
      Alert.alert('OTP Resent', `A new 6-digit reset OTP was sent to ${res.maskedEmail || maskedEmail}`);
    } catch (err: any) {
      Alert.alert('Resend Failed', err.message || 'Could not resend verification code.');
    } finally {
      setResending(false);
    }
  };

  const handleVerifyAndReset = async () => {
    const cleanOtp = otp.replace(/\D/g, '').trim();
    if (cleanOtp.length !== 6) {
      Alert.alert('Invalid OTP', 'Please enter the 6-digit verification code sent to your email.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      Alert.alert('New Password Required', 'Please enter a new password of at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Password Mismatch', 'New Password and Confirm Password must match.');
      return;
    }

    setLoading(true);
    try {
      const verifyRes = await api.auth.verifyOtp({
        email: targetEmail.includes('@') ? targetEmail : undefined,
        contact,
        otp: cleanOtp,
        purpose: 'forgot_password',
        challengeToken,
      });

      await api.auth.resetPassword({
        contact: targetEmail || contact,
        newPassword: newPassword.trim(),
        verificationToken: verifyRes.verificationToken,
      });

      const { error: loginErr } = await signIn(targetEmail || contact, newPassword.trim());
      setLoading(false);

      if (loginErr) {
        Alert.alert('Password Updated!', 'Your merchant password has been updated. Please sign in now.', [
          { text: 'OK', onPress: () => navigation.navigate('Login') },
        ]);
      } else {
        Alert.alert('Password Updated!', 'Your password has been reset and you are now signed in.');
      }
    } catch (err: any) {
      setLoading(false);
      Alert.alert('Verification Failed', err.message || 'Invalid or expired OTP code.');
    }
  };

  const otpBoxHeight = isSmallPhone ? 46 : 54;

  return (
    <View style={[styles.container, { minHeight: windowHeight }]}>
      <StatusBar barStyle="light-content" backgroundColor={THEME.ink} translucent={Platform.OS === 'android'} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomInset + 28 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.topBanner, { paddingTop: topInset + 14 }]}>
            <TouchableOpacity style={styles.backHeaderBtn} onPress={() => navigation.goBack()}>
              <ArrowLeft size={18} color="#ffffff" />
              <Text style={styles.backHeaderText}>Back</Text>
            </TouchableOpacity>
            <View style={styles.iconCircle}>
              <ShieldCheck size={30} color={THEME.ink} />
            </View>
            <Text style={[styles.bannerTitle, { fontSize: scaleFont(22) }]}>Partner Password Reset OTP</Text>
            <Text style={styles.bannerSub}>Verify your email OTP to set a new merchant password</Text>
          </View>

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
            <View style={styles.emailBadge}>
              <Mail size={16} color={THEME.crimson} />
              <Text style={styles.emailBadgeText}>
                6-digit OTP sent to <Text style={{ fontWeight: '800', color: '#0f172a' }}>{maskedEmail}</Text>
              </Text>
            </View>

            {!!devOtp && deliveryMode !== 'smtp' && (
              <View style={styles.devOtpBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Sparkles size={14} color="#b45309" />
                  <Text style={styles.devOtpTitle}>
                    {deliveryMode === 'ethereal' ? 'Test Inbox OTP Ready' : 'Verification OTP Code'}
                  </Text>
                </View>
                <Text style={styles.devOtpDesc}>
                  Code: <Text style={{ fontWeight: '900', color: '#0f172a', letterSpacing: 2 }}>{devOtp}</Text>
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                  <TouchableOpacity style={styles.autoFillBtn} onPress={() => setOtp(devOtp)}>
                    <CheckCircle2 size={13} color="#ffffff" />
                    <Text style={styles.autoFillText}>Auto-Fill {devOtp}</Text>
                  </TouchableOpacity>
                  {!!previewUrl && (
                    <TouchableOpacity
                      style={styles.previewLinkBtn}
                      onPress={() => Linking.openURL(previewUrl).catch(() => {})}
                    >
                      <ExternalLink size={13} color={THEME.crimson} />
                      <Text style={styles.previewLinkText}>View Email</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            <Text style={styles.label}>Enter 6-Digit Email OTP *</Text>
            <View style={styles.otpTapArea}>
              <TouchableOpacity
                activeOpacity={1}
                onPress={() => otpInputRef.current?.focus()}
                style={[styles.otpBoxesRow, { gap: isSmallPhone ? 6 : 8 }]}
              >
                {[0, 1, 2, 3, 4, 5].map((idx) => {
                  const char = otp[idx] || '';
                  const isFocused = otp.length === idx || (idx === 5 && otp.length === 6);
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.otpBox,
                        { height: otpBoxHeight },
                        char ? styles.otpBoxFilled : null,
                        isFocused ? styles.otpBoxActive : null,
                      ]}
                    >
                      <Text style={[styles.otpDigit, { fontSize: scaleFont(20) }]}>{char}</Text>
                    </View>
                  );
                })}
              </TouchableOpacity>

              <TextInput
                ref={otpInputRef}
                value={otp}
                onChangeText={(txt) => setOtp(txt.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                style={styles.overlayOtpInput}
                autoFocus
                caretHidden
              />
            </View>

            <View style={{ marginTop: 14 }}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>New Password (min 6 characters) *</Text>
                <View style={styles.inputWrapper}>
                  <Lock size={16} color="#64748b" />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter new password"
                    placeholderTextColor="#94a3b8"
                    secureTextEntry={!showNewPass}
                    value={newPassword}
                    onChangeText={setNewPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowNewPass((v) => !v)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    {showNewPass ? <EyeOff size={17} color="#64748b" /> : <Eye size={17} color="#64748b" />}
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm New Password *</Text>
                <View style={styles.inputWrapper}>
                  <Lock size={16} color="#64748b" />
                  <TextInput
                    style={styles.input}
                    placeholder="Re-enter new password"
                    placeholderTextColor="#94a3b8"
                    secureTextEntry={!showConfirmPass}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPass((v) => !v)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    {showConfirmPass ? <EyeOff size={17} color="#64748b" /> : <Eye size={17} color="#64748b" />}
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleVerifyAndReset}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Text style={styles.submitBtnText}>Verify OTP & Reset Password</Text>
                  <ArrowRight size={18} color="#ffffff" />
                </>
              )}
            </TouchableOpacity>

            <View style={styles.resendRow}>
              <Text style={styles.resendHint}>Didn&apos;t receive the email? </Text>
              <TouchableOpacity
                onPress={handleResendOtp}
                disabled={countdown > 0 || resending}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
              >
                <RefreshCw size={13} color={countdown > 0 ? THEME.mutedLight : THEME.crimson} />
                <Text style={[styles.resendLink, countdown > 0 && { color: '#94a3b8' }]}>
                  {resending ? 'Sending...' : countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  scrollContent: { flexGrow: 1 },
  topBanner: {
    backgroundColor: THEME.ink,
    paddingBottom: 42,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  },
  backHeaderBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  backHeaderText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: THEME.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    elevation: 5,
  },
  bannerTitle: { fontFamily: THEME.displayFont, fontWeight: '700', color: '#ffffff', textAlign: 'center' },
  bannerSub: { fontSize: 12.5, color: '#D6D3CD', fontWeight: '500', marginTop: 4, textAlign: 'center' },
  card: {
    backgroundColor: THEME.card,
    marginTop: -24,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  emailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.crimsonSoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F4CFC9',
  },
  emailBadgeText: { fontSize: 13, color: THEME.ink, flex: 1 },
  devOtpBox: {
    backgroundColor: THEME.amberSoft,
    borderWidth: 1,
    borderColor: '#F5DF98',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  devOtpTitle: { fontSize: 12, fontWeight: '800', color: THEME.ink },
  devOtpDesc: { fontSize: 13, color: THEME.inkSecondary },
  autoFillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.ink,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  autoFillText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  previewLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  previewLinkText: { color: THEME.crimson, fontSize: 12, fontWeight: '700' },
  label: { fontSize: 12, fontWeight: '700', color: THEME.inkSecondary, marginBottom: 8 },
  otpTapArea: {
    position: 'relative',
    marginBottom: 4,
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  otpBox: {
    flex: 1,
    minWidth: 0,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: THEME.border,
    backgroundColor: THEME.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxFilled: {
    borderColor: THEME.crimson,
    backgroundColor: THEME.crimsonSoft,
  },
  otpBoxActive: {
    borderColor: THEME.ink,
    borderWidth: 2,
  },
  otpDigit: { fontWeight: '900', color: THEME.ink },
  overlayOtpInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.02,
    fontSize: 20,
  },
  inputGroup: { marginBottom: 14 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.2,
    borderColor: THEME.border,
    backgroundColor: THEME.bg,
    borderRadius: 14,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  input: { flex: 1, fontSize: 14, color: THEME.ink, paddingVertical: 10 },
  submitBtn: {
    backgroundColor: THEME.crimson,
    borderRadius: 14,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
    shadowColor: THEME.crimson,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnText: { color: '#ffffff', fontSize: 14.5, fontWeight: '800' },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    flexWrap: 'wrap',
  },
  resendHint: { fontSize: 13, color: THEME.muted },
  resendLink: { fontSize: 13, fontWeight: '800', color: THEME.crimson },
});
