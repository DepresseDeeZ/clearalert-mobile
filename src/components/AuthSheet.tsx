import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCircle2, LogOut, Shield } from 'lucide-react-native';
import { getApiBase } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

export interface MobileAuthUser {
  id: string;
  email: string;
  displayName: string;
  familyCode: string;
  language?: string;
}

interface AuthSheetProps {
  visible: boolean;
  onClose: () => void;
  user: MobileAuthUser | null;
  syncStatus: string;
  onAuthSuccess: (token: string, user: MobileAuthUser) => void;
  onSignOut: () => void;
}

export const AuthSheet: React.FC<AuthSheetProps> = ({
  visible,
  onClose,
  user,
  syncStatus,
  onAuthSuccess,
  onSignOut,
}) => {
  const c = usePalette();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    if (!isSupabaseConfigured || !supabase) {
      setError('Google Sign-In needs EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY connected to a Supabase project. You can use email sign-in below right now.');
      return;
    }
    setGoogleLoading(true);
    try {
      const { data: oauthData, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          skipBrowserRedirect: Platform.OS !== 'web',
        },
      });
      if (oauthError) {
        setError(oauthError.message);
      } else if (Platform.OS !== 'web' && oauthData?.url) {
        await Linking.openURL(oauthData.url);
      }
    } catch {
      setError('Could not start Google Sign-In right now.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async () => {
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (mode === 'register' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const resp = await fetch(`${getApiBase()}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'register'
            ? { email: email.trim(), password, displayName: displayName.trim() || email.split('@')[0] }
            : { email: email.trim(), password }
        ),
      });
      const data = await resp.json();
      if (!resp.ok || !data.token || !data.user) {
        setError(data.error || 'Could not complete sign in.');
      } else {
        setPassword('');
        onAuthSuccess(data.token, data.user);
        onClose();
      }
    } catch {
      setError('Could not reach the server. Alerts stay accessible without an account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
        <View style={[styles.header, { borderBottomColor: c.separator }]}>
          <Text style={[TYPE.headline, { color: c.label }]}>
            {user ? 'ClearAlert Account' : 'Sign in'}
          </Text>
          <ScalePressable onPress={onClose} style={styles.doneBtn}>
            <Text style={[TYPE.headline, { color: c.blue }]}>Done</Text>
          </ScalePressable>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={[TYPE.footnote, { color: c.labelSecondary, lineHeight: 19 }]}>
              {user
                ? 'Your household settings, supplies, and family room code sync across web and mobile.'
                : 'Optional: emergency alerts always work without an account. Sign in to sync your household across devices.'}
            </Text>

            {user ? (
              <View style={[styles.card, { backgroundColor: c.surface }]}>
                <View style={styles.signedRow}>
                  <CheckCircle2 size={18} color={c.green} strokeWidth={2.2} />
                  <Text style={[styles.signedText, { color: c.green }]}>Signed in</Text>
                </View>
                <Text style={[TYPE.title2, { color: c.label }]}>{user.displayName}</Text>
                <Text style={[TYPE.subheadline, { color: c.labelSecondary }]}>{user.email}</Text>

                <View style={[styles.codeRow, { borderTopColor: c.separator }]}>
                  <Text style={[TYPE.footnote, { color: c.labelSecondary }]}>Family room code</Text>
                  <Text style={[styles.codeVal, { color: c.label }]}>{user.familyCode}</Text>
                </View>

                <Text style={[TYPE.caption, { color: c.labelTertiary }]}>{syncStatus}</Text>

                <ScalePressable
                  onPress={() => {
                    onSignOut();
                    onClose();
                  }}
                  style={[styles.signOutBtn, { backgroundColor: c.redBg }]}
                >
                  <LogOut size={16} color={c.red} strokeWidth={2.1} />
                  <Text style={[styles.signOutText, { color: c.red }]}>Sign out</Text>
                </ScalePressable>
              </View>
            ) : (
              <View style={[styles.card, { backgroundColor: c.surface }]}>
                <ScalePressable
                  onPress={handleGoogleSignIn}
                  style={[styles.googleBtn, { borderColor: c.separatorOpaque, backgroundColor: c.bg, opacity: googleLoading ? 0.6 : 1 }]}
                >
                  <View style={styles.googleBadge}>
                    <Text style={styles.googleBadgeText}>G</Text>
                  </View>
                  <Text style={[styles.googleText, { color: c.label }]}>
                    {googleLoading ? 'Opening Google...' : 'Continue with Google'}
                  </Text>
                </ScalePressable>

                <View style={styles.orRow}>
                  <View style={[styles.orLine, { backgroundColor: c.separator }]} />
                  <Text style={[TYPE.caption, { color: c.labelTertiary }]}>or with email</Text>
                  <View style={[styles.orLine, { backgroundColor: c.separator }]} />
                </View>

                <View style={[styles.segmentWrap, { backgroundColor: c.fill }]}>
                  <ScalePressable
                    onPress={() => {
                      setMode('login');
                      setError('');
                    }}
                    style={[
                      styles.segmentBtn,
                      mode === 'login' && { backgroundColor: c.surface },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: mode === 'login' ? c.label : c.labelSecondary },
                      ]}
                    >
                      Sign in
                    </Text>
                  </ScalePressable>
                  <ScalePressable
                    onPress={() => {
                      setMode('register');
                      setError('');
                    }}
                    style={[
                      styles.segmentBtn,
                      mode === 'register' && { backgroundColor: c.surface },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: mode === 'register' ? c.label : c.labelSecondary },
                      ]}
                    >
                      Create account
                    </Text>
                  </ScalePressable>
                </View>

                {mode === 'register' && (
                  <View style={styles.field}>
                    <Text style={[styles.label, { color: c.labelSecondary }]}>Display name</Text>
                    <TextInput
                      value={displayName}
                      onChangeText={setDisplayName}
                      placeholder="Your name"
                      placeholderTextColor={c.labelTertiary}
                      autoCapitalize="words"
                      style={[styles.input, { color: c.label, backgroundColor: c.bg, borderColor: c.separatorOpaque }]}
                    />
                  </View>
                )}

                <View style={styles.field}>
                  <Text style={[styles.label, { color: c.labelSecondary }]}>Email</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor={c.labelTertiary}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[styles.input, { color: c.label, backgroundColor: c.bg, borderColor: c.separatorOpaque }]}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={[styles.label, { color: c.labelSecondary }]}>
                    Password {mode === 'register' ? '(min 8 characters)' : ''}
                  </Text>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter password"
                    placeholderTextColor={c.labelTertiary}
                    secureTextEntry
                    autoCapitalize="none"
                    style={[styles.input, { color: c.label, backgroundColor: c.bg, borderColor: c.separatorOpaque }]}
                  />
                </View>

                {Boolean(error) && (
                  <View style={[styles.errorBox, { backgroundColor: c.redBg }]}>
                    <Text style={[styles.errorText, { color: c.red }]}>{error}</Text>
                  </View>
                )}

                <ScalePressable
                  onPress={handleSubmit}
                  style={[styles.submitBtn, { backgroundColor: c.label, opacity: loading ? 0.6 : 1 }]}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color={c.bg} />
                  ) : (
                    <Text style={[styles.submitText, { color: c.bg }]}>
                      {mode === 'register' ? 'Create account' : 'Sign in'}
                    </Text>
                  )}
                </ScalePressable>

                <View style={styles.secRow}>
                  <Shield size={13} color={c.labelTertiary} strokeWidth={2} />
                  <Text style={[TYPE.caption, { color: c.labelTertiary }]}>
                    Passwords hashed with scrypt on the server
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  doneBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  body: { padding: SPACE.xl, gap: SPACE.lg, paddingBottom: 40 },
  card: { borderRadius: RADIUS.group, padding: SPACE.xl, gap: SPACE.md },
  signedRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  signedText: { fontSize: 13.5, fontWeight: '700' },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACE.md,
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  codeVal: { fontSize: 16, fontWeight: '700', letterSpacing: 0.6, fontVariant: ['tabular-nums'] },
  signOutBtn: {
    minHeight: 46,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  signOutText: { fontSize: 15, fontWeight: '600' },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: { fontSize: 14, fontWeight: '600' },
  field: { gap: 6 },
  label: { fontSize: 12.5, fontWeight: '600' },
  input: {
    minHeight: 46,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 13,
    fontSize: 15,
  },
  errorBox: { borderRadius: 11, padding: 12 },
  errorText: { fontSize: 13, fontWeight: '500', lineHeight: 18 },
  submitBtn: {
    minHeight: 48,
    borderRadius: RADIUS.button,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitText: { fontSize: 15.5, fontWeight: '700' },
  secRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 2 },
  googleBtn: {
    minHeight: 46,
    borderRadius: RADIUS.button,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  googleBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBadgeText: { fontSize: 12, fontWeight: '800', color: '#09090B' },
  googleText: { fontSize: 14.5, fontWeight: '600' },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  orLine: { flex: 1, height: StyleSheet.hairlineWidth },
});
