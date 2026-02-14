import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Button,
  Card,
  TextInput,
  Typography,
  Avatar,
  Modal,
  LoadingSpinner,
  Icon,
} from '../components/ui';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { colors, spacing } from '../theme';
import type { IconName } from '../components/ui';

const ICON_NAMES: IconName[] = [
  'plus', 'gear', 'back', 'lock', 'mic', 'play',
  'stop', 'camera', 'check', 'x', 'star', 'trash',
];

export const DevComponentShowcase: React.FC = () => {
  const [inputValue, setInputValue] = useState('');
  const [errorInputValue, setErrorInputValue] = useState('');
  const [modalVisible, setModalVisible] = useState(false);

  return (
    <ScreenContainer scrollable>
      <Header title="Component Showcase" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Typography Section */}
        <Section title="Typography">
          <Typography variant="hero">Hero Text</Typography>
          <Typography variant="h1">Heading 1</Typography>
          <Typography variant="h2">Heading 2</Typography>
          <Typography variant="h3">Heading 3</Typography>
          <Typography variant="body">
            Body text - The quick brown fox jumps over the lazy dog.
          </Typography>
          <Typography variant="bodyBold">Body Bold text</Typography>
          <Typography variant="caption" color={colors.textSecondary}>
            Caption text - secondary color
          </Typography>
          <Typography variant="small" color={colors.textLight}>
            Small text - light color
          </Typography>
        </Section>

        {/* Button Variants */}
        <Section title="Buttons - Variants">
          <Button onPress={() => {}} variant="primary">
            Primary Button
          </Button>
          <Spacer />
          <Button onPress={() => {}} variant="secondary">
            Secondary Button
          </Button>
          <Spacer />
          <Button onPress={() => {}} variant="outline">
            Outline Button
          </Button>
          <Spacer />
          <Button onPress={() => {}} variant="ghost">
            Ghost Button
          </Button>
        </Section>

        {/* Button Sizes */}
        <Section title="Buttons - Sizes">
          <Button onPress={() => {}} size="sm">
            Small
          </Button>
          <Spacer />
          <Button onPress={() => {}} size="md">
            Medium
          </Button>
          <Spacer />
          <Button onPress={() => {}} size="lg">
            Large
          </Button>
        </Section>

        {/* Button States */}
        <Section title="Buttons - States">
          <Button onPress={() => {}} disabled>
            Disabled
          </Button>
          <Spacer />
          <Button onPress={() => {}} loading>
            Loading
          </Button>
          <Spacer />
          <Button
            onPress={() => {}}
            icon={<Icon name="star" size={18} color={colors.textOnPrimary} />}
          >
            With Icon
          </Button>
        </Section>

        {/* Text Inputs */}
        <Section title="Text Inputs">
          <TextInput
            label="Standard Input"
            value={inputValue}
            onChangeText={setInputValue}
            placeholder="Type something..."
            helperText="This is helper text"
          />
          <TextInput
            label="Input with Error"
            value={errorInputValue}
            onChangeText={setErrorInputValue}
            placeholder="Invalid input"
            error="This field is required"
          />
          <TextInput
            label="Password Input"
            value=""
            onChangeText={() => {}}
            placeholder="Enter password"
            secureTextEntry
          />
          <TextInput
            label="Disabled Input"
            value="Cannot edit"
            onChangeText={() => {}}
            editable={false}
          />
        </Section>

        {/* Cards */}
        <Section title="Cards">
          <Card variant="elevated">
            <Typography variant="h3">Elevated Card</Typography>
            <Typography variant="body" color={colors.textSecondary}>
              This card has a shadow elevation.
            </Typography>
          </Card>
          <Spacer />
          <Card variant="outlined">
            <Typography variant="h3">Outlined Card</Typography>
            <Typography variant="body" color={colors.textSecondary}>
              This card has a border outline.
            </Typography>
          </Card>
          <Spacer />
          <Card variant="flat">
            <Typography variant="h3">Flat Card</Typography>
            <Typography variant="body" color={colors.textSecondary}>
              This card has a flat background.
            </Typography>
          </Card>
        </Section>

        {/* Avatars */}
        <Section title="Avatars">
          <View style={styles.row}>
            <Avatar name="Alice" size="sm" />
            <Spacer horizontal />
            <Avatar name="Bob Smith" size="md" />
            <Spacer horizontal />
            <Avatar name="Charlie" size="lg" />
            <Spacer horizontal />
            <Avatar name="Diana Prince" size="xl" />
          </View>
        </Section>

        {/* Loading Spinners */}
        <Section title="Loading Spinners">
          <View style={styles.row}>
            <LoadingSpinner size="sm" />
            <Spacer horizontal />
            <LoadingSpinner size="md" />
            <Spacer horizontal />
            <LoadingSpinner size="lg" />
            <Spacer horizontal />
            <LoadingSpinner size="md" color={colors.accent} />
            <Spacer horizontal />
            <LoadingSpinner size="md" color={colors.secondary} />
          </View>
        </Section>

        {/* Icons */}
        <Section title="Icons">
          <View style={styles.iconGrid}>
            {ICON_NAMES.map((name) => (
              <View key={name} style={styles.iconItem}>
                <Icon name={name} size={24} color={colors.textPrimary} />
                <Typography variant="small" color={colors.textSecondary}>
                  {name}
                </Typography>
              </View>
            ))}
          </View>
        </Section>

        {/* Modal */}
        <Section title="Modal">
          <Button onPress={() => setModalVisible(true)} variant="outline">
            Open Modal
          </Button>
          <Modal
            visible={modalVisible}
            onClose={() => setModalVisible(false)}
            title="Example Modal"
          >
            <Typography variant="body">
              This is a bottom-sheet-style modal. Tap the backdrop or drag down
              to close.
            </Typography>
            <Spacer />
            <Button onPress={() => setModalVisible(false)}>
              Close Modal
            </Button>
          </Modal>
        </Section>

        {/* Color Palette */}
        <Section title="Color Palette">
          <View style={styles.colorRow}>
            <ColorSwatch color={colors.primary} label="Primary" />
            <ColorSwatch color={colors.secondary} label="Secondary" />
            <ColorSwatch color={colors.accent} label="Accent" />
            <ColorSwatch color={colors.tertiary} label="Tertiary" />
          </View>
          <Spacer />
          <View style={styles.colorRow}>
            <ColorSwatch color={colors.success} label="Success" />
            <ColorSwatch color={colors.error} label="Error" />
            <ColorSwatch color={colors.warning} label="Warning" />
            <ColorSwatch color={colors.info} label="Info" />
          </View>
        </Section>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </ScreenContainer>
  );
};

// -- Helper Components --

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <View style={styles.section}>
    <Typography variant="h2" style={styles.sectionTitle}>
      {title}
    </Typography>
    {children}
  </View>
);

const Spacer: React.FC<{ horizontal?: boolean }> = ({ horizontal }) => (
  <View
    style={
      horizontal
        ? { width: spacing.md }
        : { height: spacing.sm }
    }
  />
);

const ColorSwatch: React.FC<{ color: string; label: string }> = ({
  color,
  label,
}) => (
  <View style={styles.swatchContainer}>
    <View style={[styles.swatch, { backgroundColor: color }]} />
    <Typography variant="small" align="center">
      {label}
    </Typography>
  </View>
);

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    marginBottom: spacing.md,
    color: colors.textPrimary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  iconItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 72,
    height: 72,
    margin: spacing.xs,
  },
  colorRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  swatchContainer: {
    alignItems: 'center',
  },
  swatch: {
    width: 48,
    height: 48,
    borderRadius: spacing.sm,
    marginBottom: spacing.xs,
  },
  bottomPadding: {
    height: spacing.xxl,
  },
});
