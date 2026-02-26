import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { fontFamilies } from '../theme/typography';
import { useUserProfileStore } from '../stores/userProfileStore';
import type { RootScreenProps } from '../navigation/types';
import type { SupportedLanguage } from '../types';

const LANGUAGES: { code: SupportedLanguage; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'de', name: 'German' },
  { code: 'zh', name: 'Chinese' },
];

export const LanguageSelectionModal: React.FC<
  RootScreenProps<'LanguageSelection'>
> = ({ navigation }) => {
  const currentLanguage = useUserProfileStore((s) => s.selectedLanguage);
  const subscriptionStatus = useUserProfileStore((s) => s.subscriptionStatus);
  const setLanguage = useUserProfileStore((s) => s.setLanguage);

  const [selectedLanguage, setSelectedLanguage] =
    useState<SupportedLanguage>(currentLanguage);

  const isFreeTier = subscriptionStatus === 'free';

  const handleSave = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setLanguage(selectedLanguage);
    navigation.goBack();
  };

  const handleCancel = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.goBack();
  };

  const handleLanguagePress = (code: SupportedLanguage) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (code !== 'en' && isFreeTier) {
      navigation.navigate('StartTrial', { feature: 'Multi-language support' });
      return;
    }
    setSelectedLanguage(code);
  };

  return (
    <ScreenContainer testID="language-selection-modal">
      <View style={styles.content}>
        <Text style={styles.title}>SELECT LANGUAGE</Text>

        <View style={styles.languageList}>
          {LANGUAGES.map((language) => {
            const isLocked = language.code !== 'en' && isFreeTier;
            const isSelected = selectedLanguage === language.code;
            return (
              <Pressable
                key={language.code}
                onPress={() => handleLanguagePress(language.code)}
                accessibilityLabel={
                  isLocked
                    ? `${language.name} - premium feature`
                    : `Select ${language.name}`
                }
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.languageItem,
                  isSelected && styles.languageItemSelected,
                  pressed && styles.languageItemPressed,
                ]}
              >
                <Text
                  style={[
                    styles.languageText,
                    isSelected && styles.languageTextSelected,
                    isLocked && styles.languageTextLocked,
                  ]}
                >
                  {language.name}
                </Text>
                <View style={styles.languageItemRight}>
                  {isLocked ? (
                    <Icon name="lock" size={16} color="#B0A898" />
                  ) : isSelected ? (
                    <View style={styles.checkCircle}>
                      <Icon name="check" size={14} color="#FFFFFF" />
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.buttonRow}>
          <Pressable
            onPress={handleCancel}
            style={({ pressed }) => [
              styles.button,
              styles.cancelButton,
              pressed && styles.buttonPressed,
            ]}
            accessibilityLabel="Cancel language selection"
            accessibilityRole="button"
          >
            <Text style={styles.cancelButtonText}>CANCEL</Text>
          </Pressable>
          <Pressable
            onPress={handleSave}
            style={({ pressed }) => [
              styles.button,
              styles.saveButton,
              pressed && styles.buttonPressed,
            ]}
            accessibilityLabel="Save language selection"
            accessibilityRole="button"
          >
            <Text style={styles.saveButtonText}>SAVE</Text>
          </Pressable>
        </View>
      </View>

      {/* Back button */}
      <Pressable
        onPress={handleCancel}
        style={styles.backButton}
        accessibilityLabel="Go back"
        accessibilityRole="button"
      >
        <Icon name="back" size={28} color="#8ECFC0" />
      </Pressable>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 80,
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: fontFamilies.regular,
    fontSize: 28,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  languageList: {
    gap: spacing.sm,
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 16,
    backgroundColor: '#F5F0E1',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  languageItemSelected: {
    borderColor: '#8ECFC0',
    backgroundColor: '#F0FAF7',
  },
  languageItemPressed: {
    opacity: 0.8,
  },
  languageText: {
    fontFamily: fontFamilies.regular,
    fontSize: 18,
    color: colors.textPrimary,
  },
  languageTextSelected: {
    fontFamily: fontFamilies.regular,
    color: '#6BA89E',
  },
  languageTextLocked: {
    color: '#B0A898',
  },
  languageItemRight: {
    width: 28,
    alignItems: 'center',
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#8ECFC0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F0E1',
  },
  saveButton: {
    backgroundColor: '#8ECFC0',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  cancelButtonText: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: '#8B7E5A',
  },
  saveButtonText: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: '#FFFFFF',
  },
  backButton: {
    position: 'absolute',
    bottom: 30,
    left: spacing.lg,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
