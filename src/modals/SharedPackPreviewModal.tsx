import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Image } from 'expo-image';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { useAuthStore } from '../stores/authStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useGameStore } from '../stores/gameStore';
import * as sharingService from '../services/firebase/sharingService';
import type { RootScreenProps } from '../navigation/types';
import type { CustomGame, SharedPack } from '../types';

type Status =
  | { kind: 'loading' }
  | { kind: 'unavailable'; reason: string }
  | { kind: 'blocked' }
  | { kind: 'ready'; pack: SharedPack };

const DAILY_IMPORT_LIMIT = 10;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const SharedPackPreviewModal: React.FC<RootScreenProps<'SharedPackPreview'>> = ({
  navigation,
  route,
}) => {
  const { shareCode } = route.params;
  const user = useAuthStore((s) => s.user);
  const subscriptionStatus = useUserProfileStore((s) => s.subscriptionStatus);
  const addGame = useGameStore((s) => s.addGame);
  const customGames = useGameStore((s) => s.customGames);
  const [status, setStatus] = useState<Status>({ kind: 'loading' });
  const [isImporting, setIsImporting] = useState(false);

  const isPremium = subscriptionStatus === 'premium' || subscriptionStatus === 'trial';
  const alreadyImported = status.kind === 'ready'
    ? customGames.some((g) => g.sourceShareCode === shareCode)
    : false;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const pack = await sharingService.getShareByCode(shareCode);
        if (cancelled) return;
        if (!pack) {
          setStatus({ kind: 'unavailable', reason: 'This shared pack no longer exists.' });
          return;
        }
        if (pack.revokedAt) {
          setStatus({
            kind: 'unavailable',
            reason: 'The creator has removed this shared pack.',
          });
          return;
        }
        if (user?.uid) {
          const blocked = await sharingService.isCreatorBlocked({
            userId: user.uid,
            creatorId: pack.ownerId,
          });
          if (blocked) {
            setStatus({ kind: 'blocked' });
            return;
          }
        }
        setStatus({ kind: 'ready', pack });
      } catch {
        if (!cancelled) {
          setStatus({ kind: 'unavailable', reason: 'Could not load this pack. Try again later.' });
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [shareCode, user?.uid]);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.goBack();
  };

  const handleImport = useCallback(async () => {
    if (status.kind !== 'ready') return;
    if (!isPremium) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      navigation.replace('StartTrial', { feature: 'Shared game packs' });
      return;
    }
    if (!user?.uid) {
      Alert.alert(
        'Sign In Required',
        'You need to be signed in to save shared packs. Open Parent Controls to sign in.',
      );
      return;
    }
    if (alreadyImported) {
      Alert.alert('Already Added', 'This pack is already in your games.');
      return;
    }

    const importedToday = customGames.filter(
      (g) => g.sourceShareCode && Date.now() - new Date(g.createdAt).getTime() < ONE_DAY_MS,
    ).length;
    if (importedToday >= DAILY_IMPORT_LIMIT) {
      Alert.alert(
        'Daily Limit Reached',
        `You've added ${DAILY_IMPORT_LIMIT} shared packs today. Please try again tomorrow.`,
      );
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setIsImporting(true);
    try {
      const { pack } = status;
      const newId = `shared-${pack.shareCode}-${Date.now()}`;
      const imported: CustomGame = {
        id: newId,
        name: pack.name,
        coverImageUrl: pack.coverImageUrl,
        coverImageThumbnailUrl: '',
        tiles: pack.tiles.map((t) => ({
          index: t.index,
          imageUrl: t.imageUrl,
          imageThumbnailUrl: t.imageThumbnailUrl,
          audioUrl: t.audioUrl,
          label: t.label,
        })),
        isComplete: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        sourceShareCode: pack.shareCode,
        sourceOwnerId: pack.ownerId,
        sourceCreatorName: pack.creatorDisplayName,
      };
      addGame(imported);
      Alert.alert('Pack Added!', `"${pack.name}" is now in your games.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch {
      Alert.alert('Could Not Import', 'Please try again.');
    } finally {
      setIsImporting(false);
    }
  }, [status, isPremium, user?.uid, alreadyImported, addGame, navigation]);

  const handleReport = useCallback(() => {
    if (status.kind !== 'ready' || !user?.uid) return;
    const { pack } = status;
    Alert.alert(
      'Report This Pack',
      'Flag this pack for review if it contains content that\'s inappropriate for children. Our team will look into it within 24 hours.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          style: 'destructive',
          onPress: async () => {
            try {
              await sharingService.reportShare({
                shareCode: pack.shareCode,
                reporterId: user.uid,
                reason: 'user-reported-inappropriate',
              });
              Alert.alert(
                'Thanks for reporting',
                'Our team will review this pack shortly.',
              );
            } catch {
              Alert.alert('Could Not Report', 'Please try again later.');
            }
          },
        },
      ],
    );
  }, [status, user?.uid]);

  const handleBlock = useCallback(() => {
    if (status.kind !== 'ready' || !user?.uid) return;
    const { pack } = status;
    Alert.alert(
      'Block This Creator?',
      `You won't see shared packs from ${pack.creatorDisplayName || 'this creator'} again. You can unblock anytime from Parent Controls.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              await sharingService.blockCreator({
                userId: user.uid,
                creatorId: pack.ownerId,
              });
              navigation.goBack();
            } catch {
              Alert.alert('Could Not Block', 'Please try again later.');
            }
          },
        },
      ],
    );
  }, [status, user?.uid, navigation]);

  return (
    <ScreenContainer scrollable testID="shared-pack-preview">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {status.kind === 'loading' && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#8ECFC0" />
          </View>
        )}

        {status.kind === 'unavailable' && (
          <View style={styles.center}>
            <Icon name="x" size={48} color="#E8E0D0" />
            <Text style={styles.title}>PACK UNAVAILABLE</Text>
            <Text style={styles.prompt}>{status.reason}</Text>
            <Pressable
              onPress={handleBack}
              style={({ pressed }) => [
                styles.button,
                styles.submitButton,
                pressed && styles.buttonPressed,
                styles.singleButton,
              ]}
            >
              <Text style={styles.submitButtonText}>CLOSE</Text>
            </Pressable>
          </View>
        )}

        {status.kind === 'blocked' && (
          <View style={styles.center}>
            <Icon name="lock" size={48} color="#E8E0D0" />
            <Text style={styles.title}>CREATOR BLOCKED</Text>
            <Text style={styles.prompt}>
              You've blocked the creator of this pack. Unblock them in Parent Controls to see their shares.
            </Text>
            <Pressable
              onPress={handleBack}
              style={({ pressed }) => [
                styles.button,
                styles.submitButton,
                pressed && styles.buttonPressed,
                styles.singleButton,
              ]}
            >
              <Text style={styles.submitButtonText}>CLOSE</Text>
            </Pressable>
          </View>
        )}

        {status.kind === 'ready' && (
          <>
            <Text style={styles.title}>SHARED PACK</Text>
            <View style={styles.coverContainer}>
              {status.pack.coverImageUrl ? (
                <Image
                  source={{ uri: status.pack.coverImageUrl }}
                  style={styles.coverImage}
                  contentFit="cover"
                />
              ) : status.pack.tiles[0]?.imageUrl ? (
                <Image
                  source={{ uri: status.pack.tiles[0].imageUrl }}
                  style={styles.coverImage}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.coverPlaceholder}>
                  <Icon name="star" size={40} color="#B0A898" />
                </View>
              )}
            </View>
            <Text style={styles.packName} numberOfLines={2}>
              {status.pack.name}
            </Text>
            <Text style={styles.creator}>
              Shared by {status.pack.creatorDisplayName || 'a BrightSprouts parent'}
            </Text>
            <Text style={styles.tileCount}>
              {status.pack.tiles.length} tiles
            </Text>

            <View style={styles.tileGrid}>
              {status.pack.tiles.slice(0, 6).map((t, i) => (
                <View key={i} style={styles.tilePreview}>
                  {t.imageUrl ? (
                    <Image
                      source={{ uri: t.imageUrl }}
                      style={styles.tileImage}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={styles.tilePlaceholder} />
                  )}
                </View>
              ))}
            </View>

            {!isPremium && (
              <Text style={styles.upgradeHint}>
                Unlock Premium to play packs shared by other parents.
              </Text>
            )}

            <Pressable
              onPress={handleImport}
              disabled={isImporting || alreadyImported}
              style={({ pressed }) => [
                styles.button,
                styles.submitButton,
                (isImporting || alreadyImported) && styles.submitButtonDisabled,
                pressed && !isImporting && !alreadyImported && styles.buttonPressed,
                styles.singleButton,
              ]}
              accessibilityLabel="Add to my games"
              accessibilityRole="button"
            >
              {isImporting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {alreadyImported
                    ? 'ALREADY ADDED'
                    : isPremium
                    ? 'ADD TO MY GAMES'
                    : 'UNLOCK PREMIUM TO PLAY'}
                </Text>
              )}
            </Pressable>

            <View style={styles.reportRow}>
              <Pressable
                onPress={handleReport}
                style={styles.reportButton}
                accessibilityLabel="Report this pack"
                accessibilityRole="button"
              >
                <Icon name="flag" size={16} color="#B0A898" />
                <Text style={styles.reportText}>Report</Text>
              </Pressable>
              <Pressable
                onPress={handleBlock}
                style={styles.reportButton}
                accessibilityLabel="Block this creator"
                accessibilityRole="button"
              >
                <Icon name="x" size={16} color="#B0A898" />
                <Text style={styles.reportText}>Block Creator</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>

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
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 80,
    paddingBottom: 120,
  },
  center: {
    alignItems: 'center',
    paddingTop: 60,
  },
  title: {
    fontSize: 22,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  prompt: {
    fontSize: 16,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  coverContainer: {
    width: 180,
    height: 180,
    alignSelf: 'center',
    borderRadius: 20,
    overflow: 'hidden',
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  coverImage: {
    width: 180,
    height: 180,
  },
  coverPlaceholder: {
    width: 180,
    height: 180,
    backgroundColor: '#F5F0E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  packName: {
    fontSize: 24,
    ...ralewayStyle('700'),
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  creator: {
    fontSize: 15,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  tileCount: {
    fontSize: 13,
    ...ralewayStyle('500'),
    color: '#B0A898',
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: spacing.lg,
  },
  tilePreview: {
    width: 56,
    height: 56,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F5F0E1',
  },
  tileImage: {
    width: 56,
    height: 56,
  },
  tilePlaceholder: {
    width: 56,
    height: 56,
    backgroundColor: '#E8E0D0',
  },
  upgradeHint: {
    fontSize: 14,
    ...ralewayStyle('500'),
    color: '#B0A898',
    textAlign: 'center',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
  },
  button: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  singleButton: {
    marginTop: spacing.md,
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
  submitButtonText: {
    fontSize: 15,
    ...ralewayStyle('600'),
    color: '#FFFFFF',
  },
  reportRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.xl,
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: spacing.sm,
  },
  reportText: {
    fontSize: 13,
    ...ralewayStyle('500'),
    color: '#B0A898',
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
