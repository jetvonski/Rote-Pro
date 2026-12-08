import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { DictationField } from '@/components/DictationField';
import { Body, Button, Screen } from '@/components/ui';
import { getLimitation, saveLimitation } from '@/db/limitationRepo';
import { useAppState } from '@/state/AppState';

export default function LimitationEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const db = useSQLiteContext();
  const { profile } = useAppState();
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const item = await getLimitation(db, id);
      if (item) {
        setName(item.name);
        setValue(item.value);
      }
      setLoading(false);
    })();
  }, [db, id]);

  const canSave = name.trim().length > 0 && value.trim().length > 0 && !saving;

  const onSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await saveLimitation(db, { id, profileId: profile.id, name, value });
      router.back();
    } catch (e) {
      Alert.alert('Could not save', String(e));
      setSaving(false);
    }
  };

  if (loading) return <Screen><Body>Loading…</Body></Screen>;

  return (
    <Screen>
      <DictationField
        label="Limitation"
        placeholder="e.g. Max operating altitude"
        value={name}
        onChangeText={setName}
      />
      <DictationField label="Value" placeholder="e.g. 41,000 ft" value={value} onChangeText={setValue} />
      <Body muted>
        {'Check spoken numbers carefully: dictation may write "41000 feet" instead of "41,000 ft".'}
      </Body>
      <Button label="Save" onPress={onSave} disabled={!canSave} />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}
