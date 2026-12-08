import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DictationField } from '@/components/DictationField';
import { Body, Button, Heading } from '@/components/ui';
import { GRADING_MODE_LABELS, type GradingMode } from '@/db/types';
import { fontSize, minTouch, spacing, useColors } from '@/theme';

/** Shared by onboarding and Settings → Aircraft profile. */
export function ProfileForm({
  initialAircraft = '',
  initialGradingMode,
  submitLabel,
  onSubmit,
}: {
  initialAircraft?: string;
  initialGradingMode?: GradingMode;
  submitLabel: string;
  onSubmit: (aircraft: string, mode: GradingMode) => Promise<void>;
}) {
  const c = useColors();
  const [aircraft, setAircraft] = useState(initialAircraft);
  const [mode, setMode] = useState<GradingMode | undefined>(initialGradingMode);
  const [saving, setSaving] = useState(false);

  const canSave = aircraft.trim().length > 0 && !!mode && !saving;

  return (
    <View style={{ gap: spacing.md }}>
      <Heading>Which aircraft do you fly?</Heading>
      <DictationField
        label="Aircraft type"
        placeholder="e.g. T-6A, C-17, A320, B737"
        value={aircraft}
        onChangeText={setAircraft}
        autoCapitalize="characters"
        autoCorrect={false}
      />

      <Heading>How does your program grade recall?</Heading>
      <View accessibilityRole="radiogroup" style={{ gap: spacing.sm }}>
        {(Object.keys(GRADING_MODE_LABELS) as GradingMode[]).map((m) => {
          const selected = mode === m;
          return (
            <Pressable
              key={m}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => setMode(m)}
              style={{
                minHeight: minTouch,
                padding: spacing.md,
                borderRadius: 12,
                borderWidth: 2,
                borderColor: selected ? c.primary : c.border,
                backgroundColor: c.surface,
                gap: spacing.xs,
              }}
            >
              <Text style={{ fontSize: fontSize.button, fontWeight: '700', color: c.text }}>
                {selected ? '◉ ' : '○ '}
                {GRADING_MODE_LABELS[m].title}
              </Text>
              <Body muted>{GRADING_MODE_LABELS[m].detail}</Body>
            </Pressable>
          );
        })}
      </View>

      <Button
        label={submitLabel}
        disabled={!canSave}
        onPress={async () => {
          if (!mode) return;
          setSaving(true);
          try {
            await onSubmit(aircraft.trim(), mode);
          } finally {
            setSaving(false);
          }
        }}
      />
    </View>
  );
}
