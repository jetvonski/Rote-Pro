import { useId, useRef } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useDictation } from '@/speech/DictationProvider';
import { fontSize, minTouch, spacing, useColors } from '@/theme';

/**
 * A text field with a large microphone button for on-device dictation.
 * Spoken text is appended to whatever is already typed.
 */
export function DictationField({
  label,
  value,
  onChangeText,
  ...props
}: Omit<TextInputProps, 'value' | 'onChangeText'> & {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
}) {
  const c = useColors();
  const key = useId();
  const { availability, activeKey, lastError, start, stop, downloadModel } = useDictation();
  const listening = activeKey === key;
  const baseText = useRef('');

  const onMic = () => {
    if (listening) return stop();
    baseText.current = value.trim();
    start(key, (spoken) => {
      const joined = baseText.current ? `${baseText.current} ${spoken}` : spoken;
      onChangeText(joined);
    });
  };

  const micEnabled = availability.status === 'available';

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={{ fontSize: fontSize.label, fontWeight: '600', color: c.textMuted }}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'stretch' }}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={c.textMuted}
          value={value}
          onChangeText={onChangeText}
          multiline
          {...props}
          style={[
            {
              flex: 1,
              minHeight: minTouch,
              borderWidth: listening ? 2 : 1,
              borderColor: listening ? c.recording : c.border,
              borderRadius: 10,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              fontSize: fontSize.body,
              color: c.text,
              backgroundColor: c.surface,
            },
            props.style,
          ]}
        />
        {availability.status !== 'unavailable' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={listening ? `Stop dictating ${label}` : `Dictate ${label}`}
            accessibilityHint="Speech is converted to text on this device only"
            accessibilityState={{ disabled: !micEnabled && !listening }}
            disabled={!micEnabled && !listening}
            onPress={onMic}
            style={({ pressed }) => ({
              width: minTouch,
              minHeight: minTouch,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: listening ? c.recording : c.surface,
              borderWidth: 1,
              borderColor: c.border,
              opacity: !micEnabled && !listening ? 0.35 : pressed ? 0.7 : 1,
            })}
          >
            <Text style={{ fontSize: 24 }}>{listening ? '■' : '🎙'}</Text>
          </Pressable>
        ) : null}
      </View>
      {listening ? (
        <Text style={{ color: c.recording, fontSize: fontSize.label }}>Listening on device… tap ■ to stop</Text>
      ) : null}
      {availability.status === 'needs-model' ? (
        <Pressable accessibilityRole="button" onPress={downloadModel}>
          <Text style={{ color: c.primary, fontSize: fontSize.label }}>
            Download the offline English speech model to enable dictation
          </Text>
        </Pressable>
      ) : null}
      {lastError && !listening && (lastError.key === key || lastError.key === null) ? (
        <Text style={{ color: c.danger, fontSize: fontSize.label }}>{lastError.message}</Text>
      ) : null}
    </View>
  );
}
