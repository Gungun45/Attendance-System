import React, { useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ArrowRight } from 'lucide-react-native';
import {
  AppButton,
  OnboardingArtwork,
  type OnboardingSlideKey,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useSettings } from '../../hooks';
import type { AuthStackParamList } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Onboarding'>;

interface Slide {
  key: OnboardingSlideKey;
  title: string;
  subtitle: string;
}

const SLIDES: Slide[] = [
  {
    key: 'face',
    title: 'Mark Attendance\nwith Your Face',
    subtitle: 'Fast  •  Secure  •  Contactless',
  },
  {
    key: 'location',
    title: 'Campus Geofence\nVerification',
    subtitle: 'Location-checked attendance inside your campus boundary',
  },
  {
    key: 'history',
    title: 'Track History\n& Monthly Calendar',
    subtitle: 'Review your attendance status and face analysis logs anytime',
  },
];

export function OnboardingScreen({ navigation }: Props) {
  const { finishOnboarding } = useSettings();
  const [activeIndex, setActiveIndex] = useState(0);

  const isLast = activeIndex === SLIDES.length - 1;
  const current = SLIDES[activeIndex];

  const handleFinish = () => {
    finishOnboarding();
    navigation.replace('Login');
  };

  const handleNext = () => {
    if (isLast) {
      handleFinish();
    } else {
      setActiveIndex(prev => prev + 1);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <View style={styles.artworkWrap}>
        <OnboardingArtwork variant={current.key} size={270} />
      </View>

      <View style={styles.copySection}>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.subtitle}>{current.subtitle}</Text>

        <View style={styles.dotsRow}>
          {SLIDES.map((slide, index) => (
            <Pressable
              key={slide.key}
              onPress={() => setActiveIndex(index)}
              accessibilityRole="button"
              accessibilityLabel={`Slide ${index + 1} of ${SLIDES.length}`}
              style={[
                styles.dot,
                index === activeIndex && styles.dotActive,
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <AppButton
          label={isLast ? 'Get Started' : 'Next'}
          onPress={handleNext}
          rightIcon={<ArrowRight size={18} color={colors.white} />}
          style={styles.pillButton}
        />

        <Pressable
          onPress={handleFinish}
          accessibilityRole="button"
          accessibilityLabel="Skip onboarding"
          hitSlop={10}
          style={styles.skipButton}
        >
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.xxl,
    justifyContent: 'space-between',
  },
  artworkWrap: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xl,
  },
  copySection: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xxl,
  },
  title: {
    ...typography.display,
    fontSize: 26,
    lineHeight: 33,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.waveMid,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.primary,
  },
  footer: {
    paddingBottom: spacing.xl,
    alignItems: 'center',
  },
  pillButton: {
    borderRadius: radii.full,
  },
  skipButton: {
    marginTop: spacing.lg,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  skipText: {
    ...typography.label,
    color: colors.primary,
  },
});
