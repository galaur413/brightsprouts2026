import React, { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { Typography } from '../components/ui/Typography';
import { Icon } from '../components/ui/Icon';
import { colors, spacing, borderRadius, touchTargets } from '../theme';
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
    setLanguage(selectedLanguage);
    navigation.goBack();
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const handleLanguagePress = (code: SupportedLanguage) => {
    // Non-English languages are locked for free users
    if (code !== 'en' && isFreeTier) {
      navigation.navigate('StartTrial', { feature: 'Multi-language support' });
      return;
    }
    setSelectedLanguage(code);
  };

  return (
    <ScreenContainer testID="language-selection-modal">
      <Header
        title="Select Language"
        showBack
        onBack={handleCancel}
      />
      <View style={styles.content}>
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
                  pressed && styles.languageItemPressed,
                ]}
              >
                <Typography
                  variant="body"
                  color={
                    isSelected
                      ? colors.primary
                      : isLocked
                        ? colors.textLight
                        : colors.textPrimary
                  }
                >
                  {language.name}
                </Typography>
                <View style={styles.languageItemRight}>
                  {isLocked ? (
                    <Icon name="lock" size={18} color={colors.textLight} />
                  ) : isSelected ? (
                    <Icon name="check" size={20} color={colors.primary} />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.buttonRow}>
          <Button
            onPress={handleCancel}
            variant="outline"
            accessibilityLabel="Cancel language selection"
            style={styles.button}
          >
            Cancel
          </Button>
          <Button
            onPress={handleSave}
            accessibilityLabel="Save language selection"
            style={styles.button}
          >
            Save
          </Button>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    justifyContent: 'space-between',
  },
  languageList: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    minHeight: touchTargets.comfortable,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  languageItemRight: {
    width: 24,
    alignItems: 'center',
  },
  languageItemPressed: {
    opacity: 0.7,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  button: {
    flex: 1,
  },
});
