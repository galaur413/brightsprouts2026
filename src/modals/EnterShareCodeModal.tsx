import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput as RNTextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import * as sharingService from '../services/firebase/sharingService';
import type { RootScreenProps } from '../navigation/types';

export const EnterShareCodeModal: React.FC<RootScreenProps<'EnterShareCode'>> = ({
  navigation,
}) => {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleContinue = async () => {
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length === 0) {
      Alert.alert('Enter a Code', 'Please paste or type the 12-character share code.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setIsLoading(true);
    try {
      const pack = await sharingService.getShareByCode(trimmed);
      if (!pack) {
        Alert.alert(
          'Pack Not Found',
          "We couldn't find a shared pack with that code. Double-check the code and try again.",
        );
        return;
      }
      if (pack.revokedAt) {
        Alert.alert(
          'Pack Unavailable',
          'The creator has removed this shared pack.',
        );
        return;
      }
      navigation.replace('SharedPackPreview', { shareCode: pack.shareCode });
    } catch {
      Alert.alert('Could Not Load', 'Something went wrong. Please try again in a moment.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.goBack();
  };

  return (
    <ScreenContainer scrollable testID="enter-share-code-modal">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View style={styles.content}>
          <Text style={styles.title}>ADD A SHARED PACK</Text>
          <Text style={styles.prompt}>
            Paste or type the 12-character code another parent sent you.
          </Text>

          <RNTextInput
            value={code}
            onChangeText={(t) => setCode(t.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())}
            placeholder="ABCDEFGHJKMN"
            placeholderTextColor="#B0A898"
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            maxLength={12}
            style={styles.codeInput}
            accessibilityLabel="Share code"
          />

          <View style={styles.buttonRow}>
            <Pressable
              onPress={handleBack}
              style={({ pressed }) => [
                styles.button,
                styles.cancelButton,
                pressed && styles.buttonPressed,
              ]}
              accessibilityLabel="Cancel"
              accessibilityRole="button"
            >
              <Text style={styles.cancelButtonText}>CANCEL</Text>
            </Pressable>
            <Pressable
              onPress={handleContinue}
              disabled={isLoading}
              style={({ pressed }) => [
                styles.button,
                styles.submitButton,
                isLoading && styles.submitButtonDisabled,
                pressed && !isLoading && styles.buttonPressed,
              ]}
              accessibilityLabel="Continue"
              accessibilityRole="button"
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>CONTINUE</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <Pressable
        onPress={handleBack}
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
  flex: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 80,
  },
  title: {
    fontSize: 28,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  prompt: {
    fontSize: 16,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  codeInput: {
    fontSize: 22,
    ...ralewayStyle('600'),
    letterSpacing: 4,
    color: colors.textPrimary,
    backgroundColor: '#F5F0E1',
    borderRadius: 12,
    padding: spacing.md,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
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
  submitButton: {
    backgroundColor: '#8ECFC0',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  cancelButtonText: {
    fontSize: 15,
    ...ralewayStyle('600'),
    color: '#8B7E5A',
  },
  submitButtonText: {
    fontSize: 15,
    ...ralewayStyle('600'),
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
