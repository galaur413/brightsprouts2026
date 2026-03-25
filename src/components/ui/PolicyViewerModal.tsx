import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Modal } from './Modal';
import { PRIVACY_POLICY, TERMS_OF_USE } from '../../constants/policies';
import type { PolicyContent } from '../../constants/policies';
import { colors, spacing } from '../../theme';
import { ralewayStyle, fontSizes } from '../../theme/typography';

interface PolicyViewerModalProps {
  visible: boolean;
  onClose: () => void;
  policy: 'privacy' | 'terms';
}

const POLICY_MAP: Record<string, PolicyContent> = {
  privacy: PRIVACY_POLICY,
  terms: TERMS_OF_USE,
};

export const PolicyViewerModal: React.FC<PolicyViewerModalProps> = ({
  visible,
  onClose,
  policy,
}) => {
  const content = POLICY_MAP[policy];

  return (
    <Modal visible={visible} onClose={onClose} title={content.title}>
      <Text style={styles.lastUpdated}>Last updated: {content.lastUpdated}</Text>
      {content.sections.map((section, index) => (
        <View key={index} style={styles.section}>
          <Text style={styles.sectionHeading}>{section.heading}</Text>
          <Text style={styles.sectionBody}>{section.body}</Text>
        </View>
      ))}
    </Modal>
  );
};

const styles = StyleSheet.create({
  lastUpdated: {
    fontSize: fontSizes.xs,
    ...ralewayStyle('500'),
    color: colors.textLight,
    marginBottom: spacing.md,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionHeading: {
    fontSize: fontSizes.md,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sectionBody: {
    fontSize: fontSizes.sm,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    lineHeight: 22,
  },
});
