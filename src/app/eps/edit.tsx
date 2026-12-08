import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';

import { DictationField } from '@/components/DictationField';
import { Body, Button, Heading, IconButton, Screen } from '@/components/ui';
import { getEp, saveEp } from '@/db/epRepo';
import { useAppState } from '@/state/AppState';
import { spacing } from '@/theme';

type DraftStep = { key: number; text: string };

// Stable React keys for steps while editing (not stored).
let stepKeySeq = 0;
const newStep = (text = ''): DraftStep => ({ key: ++stepKeySeq, text });

export default function EpEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const db = useSQLiteContext();
  const { profile } = useAppState();
  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState<DraftStep[]>(() => [newStep()]);
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const ep = await getEp(db, id);
      if (ep) {
        setTitle(ep.title);
        setSteps(ep.steps.length ? ep.steps.map((s) => newStep(s.text)) : [newStep()]);
      }
      setLoading(false);
    })();
  }, [db, id]);

  const updateStep = (key: number, text: string) =>
    setSteps((prev) => prev.map((s) => (s.key === key ? { ...s, text } : s)));

  const moveStep = (index: number, delta: -1 | 1) =>
    setSteps((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const removeStep = (key: number) =>
    setSteps((prev) => (prev.length === 1 ? [newStep()] : prev.filter((s) => s.key !== key)));

  const filledSteps = steps.filter((s) => s.text.trim().length > 0);
  const canSave = title.trim().length > 0 && filledSteps.length > 0 && !saving;

  const onSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const savedId = await saveEp(db, {
        id,
        profileId: profile.id,
        title,
        stepTexts: steps.map((s) => s.text),
      });
      if (id) router.back();
      else router.replace({ pathname: '/eps/[id]', params: { id: savedId } });
    } catch (e) {
      Alert.alert('Could not save', String(e));
      setSaving(false);
    }
  };

  if (loading) return <Screen><Body>Loading…</Body></Screen>;

  return (
    <Screen>
      <DictationField
        label="Procedure title"
        placeholder="e.g. Engine Failure Immediately After Takeoff"
        value={title}
        onChangeText={setTitle}
      />

      <Heading>Steps</Heading>
      <Body muted>Type each step, or tap 🎙 and speak it. Speech is converted on this device.</Body>

      {steps.map((step, i) => (
        <View key={step.key} style={{ gap: spacing.xs }}>
          <DictationField
            label={`Step ${i + 1}`}
            value={step.text}
            onChangeText={(t) => updateStep(step.key, t)}
          />
          <View style={{ flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' }}>
            <IconButton label="▲" accessibilityLabel={`Move step ${i + 1} up`} disabled={i === 0} onPress={() => moveStep(i, -1)} />
            <IconButton
              label="▼"
              accessibilityLabel={`Move step ${i + 1} down`}
              disabled={i === steps.length - 1}
              onPress={() => moveStep(i, 1)}
            />
            <IconButton label="✕" accessibilityLabel={`Remove step ${i + 1}`} onPress={() => removeStep(step.key)} />
          </View>
        </View>
      ))}

      <Button label="+ Add step" variant="secondary" onPress={() => setSteps((prev) => [...prev, newStep()])} />
      <Button label="Save" onPress={onSave} disabled={!canSave} />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}
