import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import type { LucideIcon } from 'lucide-react-native';
import BookOpen from 'lucide-react-native/icons/book-open';
import Brain from 'lucide-react-native/icons/brain';
import Camera from 'lucide-react-native/icons/camera';
import Check from 'lucide-react-native/icons/check';
import Gamepad2 from 'lucide-react-native/icons/gamepad-2';
import Heart from 'lucide-react-native/icons/heart';
import Mic from 'lucide-react-native/icons/mic';
import Shield from 'lucide-react-native/icons/shield';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Square from 'lucide-react-native/icons/square';
import User from 'lucide-react-native/icons/user';

const icons: Record<string, LucideIcon> = { BookOpen, Brain, Camera, Check, Gamepad2, Heart, Mic, Shield, Sparkles, Square, User };

export const colors = {
  bg: '#EFF6FF',
  ink: '#0F172A',
  muted: '#475569',
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  amber: '#F59E0B',
  accent: '#EC4899',
  line: '#E4ECFC',
  white: '#FFFFFF',
  ice: '#DBEAFE',
  mutedSurface: '#F1F5FD',
  lilac: '#F3E8FF',
  pinkSurface: '#FCE7F3',
  amberSurface: '#FEF3C7',
  success: '#15803D',
  successSurface: '#DCFCE7',
  danger: '#B91C1C',
  dangerSurface: '#FEE2E2',
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 52, width: '100%', maxWidth: 700, alignSelf: 'center', gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
  brand: { fontSize: 21, fontWeight: '900', letterSpacing: -0.6, color: colors.ink },
  eyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 1.05, color: colors.primaryDark },
  h1: { fontSize: 32, fontWeight: '900', color: colors.ink, letterSpacing: -0.9, lineHeight: 39 },
  h2: { fontSize: 22, fontWeight: '800', color: colors.ink, letterSpacing: -0.4 },
  h3: { fontSize: 18, fontWeight: '800', color: colors.ink },
  text: { fontSize: 15, color: colors.muted, lineHeight: 23 },
  small: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  card: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.line, borderBottomWidth: 4, borderBottomColor: '#D5E3F8', borderRadius: 24, padding: 20, gap: 14, shadowColor: '#7194C2', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 10, elevation: 2 },
  button: { minHeight: 52, backgroundColor: colors.primary, borderRadius: 16, borderBottomWidth: 4, borderBottomColor: colors.primaryDark, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 17, paddingVertical: 12 },
  buttonText: { fontSize: 15, fontWeight: '800', color: colors.white, textAlign: 'center' },
  soft: { backgroundColor: colors.mutedSurface, borderWidth: 1.5, borderColor: colors.line, borderBottomWidth: 4, borderBottomColor: '#D5E3F8' },
  softText: { color: '#1E3A5F' },
  amber: { backgroundColor: colors.amber, borderBottomColor: '#D97706' },
  amberText: { color: '#3F2B00' },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.86 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#CBDCF5', borderRadius: 15, minHeight: 52, padding: 14, fontSize: 16, color: colors.ink },
  label: { fontSize: 13, fontWeight: '700', color: colors.ink, marginBottom: 8 },
  pill: { backgroundColor: colors.ice, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 7 },
  pillText: { fontSize: 12, color: '#1D4ED8', fontWeight: '800' },
  notice: { backgroundColor: '#EAF2FF', borderWidth: 1, borderColor: '#CBDCF5', borderRadius: 16, padding: 15 },
  error: { backgroundColor: colors.dangerSurface, borderColor: '#FECACA' },
  errorText: { color: colors.danger },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 5 },
  mascot: { width: 128, height: 128, alignSelf: 'center' },
  icon: { width: 52, height: 52, borderRadius: 17, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.ice },
  field: { gap: 0 },
  progress: { height: 12, borderRadius: 10, backgroundColor: '#DBEAFE', overflow: 'hidden' },
  progressFill: { height: 12, borderRadius: 10, backgroundColor: colors.primary },
  digits: { fontSize: 41, letterSpacing: 9, color: colors.primaryDark, fontWeight: '900', textAlign: 'center', fontVariant: ['tabular-nums'] },
  timer: { fontSize: 40, fontWeight: '900', color: colors.ink, fontVariant: ['tabular-nums'], textAlign: 'center' },
  center: { textAlign: 'center' },
  gap: { gap: 12 },
  wrap: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  code: { fontSize: 30, fontWeight: '900', letterSpacing: 4, color: colors.primaryDark, textAlign: 'center' },
  back: { minHeight: 44, justifyContent: 'center', paddingVertical: 8, paddingRight: 14 },
  backText: { fontSize: 13, color: '#1D4ED8', fontWeight: '700' },
});

export { s };

export function Icon({ name, size = 24, color = colors.primary }: { name: string; size?: number; color?: string }) {
  const Component = icons[name] ?? Shield;
  return <Component size={size} color={color} strokeWidth={2.15} />;
}

export function Screen({ children, onRefresh, refreshing = false }: { children: React.ReactNode; onRefresh?: () => void; refreshing?: boolean }) {
  return <SafeAreaView style={s.screen}><KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content} refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}>{children}</ScrollView></KeyboardAvoidingView></SafeAreaView>;
}

export function BrandMark({ size = 43 }: { size?: number }) {
  return <View accessible accessibilityRole="image" accessibilityLabel="Эмблема ScreenQuest SQ" style={{ width: size, height: size, borderRadius: size * 0.27, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primaryDark, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.2, shadowRadius: 5, elevation: 2 }}>
    <Svg width={size * 0.84} height={size * 0.84} viewBox="0 0 100 100" pointerEvents="none">
      <Path d="M43 24 C36 18 22 20 19 29 C15 39 28 43 37 48 C47 54 43 68 32 71 C25 73 18 70 16 64" fill="none" stroke={colors.white} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="60" cy="46" r="16" fill="none" stroke={colors.white} strokeWidth="8" />
      <Path d="M71 58 L82 69" fill="none" stroke="#FDE68A" strokeWidth="8" strokeLinecap="round" />
    </Svg>
  </View>;
}

export function Brand({ right }: { right?: React.ReactNode }) {
  return <View style={[s.between, { marginBottom: 5 }]}><View style={s.row}><BrandMark/><Text style={s.brand}>ScreenQuest</Text></View>{right}</View>;
}

export function Btn({ label, onPress, disabled = false, busy = false, tone = 'primary' }: { label: string; onPress: () => void; disabled?: boolean; busy?: boolean; tone?: 'primary' | 'soft' | 'amber' }) {
  const secondary = tone === 'soft';
  const amber = tone === 'amber';
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || busy }} disabled={disabled || busy} onPress={onPress} style={({ pressed }) => [s.button, secondary && s.soft, amber && s.amber, (disabled || busy) && s.disabled, pressed && !disabled && !busy && s.pressed]}>{busy ? <ActivityIndicator color={secondary || amber ? colors.primaryDark : colors.white} /> : <Text style={[s.buttonText, secondary && s.softText, amber && s.amberText]}>{label}</Text>}</Pressable>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput placeholderTextColor="#64748B" {...props} style={[s.input, props.style]} /></View>;
}

export function Notice({ text, error = false }: { text: string; error?: boolean }) {
  return <View accessibilityRole="alert" style={[s.notice, error && s.error]}><Text style={[s.text, { fontSize: 13 }, error && s.errorText]}>{text}</Text></View>;
}

export function Pill({ text }: { text: string }) {
  return <View style={s.pill}><Text style={s.pillText}>{text}</Text></View>;
}

export function Back({ label = 'Назад', onPress }: { label?: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" style={({ pressed }) => [s.back, pressed && s.pressed]} onPress={onPress}><Text style={s.backText}>‹  {label}</Text></Pressable>;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => subscription.remove();
  }, []);
  return reduced;
}

export function Penguin({ large = false }: { large?: boolean }) {
  const bob = useRef(new Animated.Value(0)).current;
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (reducedMotion) { bob.setValue(0); return; }
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: -5, duration: 1900, useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 1900, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [bob, reducedMotion]);
  const size = large ? 160 : 128;
  return <Animated.View style={{ width: size, height: size, alignSelf: 'center', transform: [{ translateY: bob }] }}>
    <View accessible accessibilityRole="image" accessibilityLabel="Пип, пингвин-помощник" style={{ width: size, height: size }}>
      <Svg width="100%" height="100%" viewBox="0 0 120 120" pointerEvents="none">
        <Circle cx="60" cy="60" r="56" fill={colors.ice} />
        <Circle cx="25" cy="34" r="3" fill="#FFFFFF" opacity="0.95" />
        <Circle cx="96" cy="84" r="2.5" fill="#FFFFFF" opacity="0.9" />
        <Ellipse cx="60" cy="70" rx="34" ry="40" fill={colors.ink} />
        <Ellipse cx="29" cy="72" rx="9" ry="22" fill={colors.ink} transform="rotate(-18 29 72)" />
        <Ellipse cx="91" cy="72" rx="9" ry="22" fill={colors.ink} transform="rotate(18 91 72)" />
        <Ellipse cx="60" cy="78" rx="23" ry="28" fill="#FFFFFF" />
        <Ellipse cx="47" cy="48" rx="10" ry="11" fill="#FFFFFF" />
        <Ellipse cx="73" cy="48" rx="10" ry="11" fill="#FFFFFF" />
        <Circle cx="49" cy="49" r="4.5" fill={colors.ink} />
        <Circle cx="71" cy="49" r="4.5" fill={colors.ink} />
        <Circle cx="50.5" cy="47" r="1.3" fill="#FFFFFF" />
        <Circle cx="72.5" cy="47" r="1.3" fill="#FFFFFF" />
        <Path d="M53 59 Q60 56 67 59 L60 68 Z" fill={colors.amber} />
        <Path d="M39 70 Q60 78 81 70 L77 78 Q60 84 43 78 Z" fill={colors.accent} />
        <Path d="M72 77 L79 88 L69 83 Z" fill="#DB2777" />
        <Ellipse cx="44" cy="108" rx="11" ry="5" fill={colors.amber} />
        <Ellipse cx="76" cy="108" rx="11" ry="5" fill={colors.amber} />
      </Svg>
    </View>
  </Animated.View>;
}

export function Celebration() {
  const progress = useRef(new Animated.Value(0)).current;
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (reducedMotion) return;
    Animated.timing(progress, { toValue: 1, duration: 1500, useNativeDriver: true }).start();
  }, [progress, reducedMotion]);
  if (reducedMotion) return null;
  const confettiColors = [colors.primary, colors.amber, colors.accent, '#7C3AED'];
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 560, zIndex: 10 }}>{Array.from({ length: 22 }, (_, i) => <Animated.View key={i} style={{ position: 'absolute', left: `${i * 4.5}%`, top: -10, width: 7, height: 13, borderRadius: 3, backgroundColor: confettiColors[i % confettiColors.length], opacity: progress.interpolate({ inputRange: [0, 0.78, 1], outputRange: [1, 1, 0] }), transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 460 + (i % 4) * 26] }) }, { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${i * 80}deg`] }) }] }} />)}</View>;
}
