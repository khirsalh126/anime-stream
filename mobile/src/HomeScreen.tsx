import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Item, latest, search } from './api';
import { Card } from './Poster';
import { C } from './theme';

export default function Home({ navigation }: any) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true); setError('');
      try { setItems(q.trim() ? await search(q.trim()) : await latest()); }
      catch (e: any) { setError('تعذّر تحميل البيانات: ' + e.message); setItems([]); }
      setLoading(false);
    }, q ? 400 : 0);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <TextInput
        value={q} onChangeText={setQ} placeholder="ابحث عن أنمي..." placeholderTextColor={C.dim}
        style={{ margin: 12, padding: 12, borderRadius: 12, backgroundColor: C.card, color: C.text, textAlign: 'right' }}
      />
      <Text style={{ color: C.text, fontWeight: '700', fontSize: 16, marginHorizontal: 14, textAlign: 'right' }}>
        {q ? 'نتائج البحث' : 'آخر الحلقات'}
      </Text>
      {loading ? <ActivityIndicator color={C.accent} style={{ marginTop: 40 }} /> : null}
      {error ? <Text style={{ color: '#f87171', textAlign: 'center', margin: 20 }}>{error}</Text> : null}
      <FlatList
        data={items} numColumns={3} keyExtractor={(i, n) => i.id + n} contentContainerStyle={{ padding: 8 }}
        renderItem={({ item }) => <Card item={item} onPress={() => navigation.navigate('Anime', { id: item.id, title: item.title })} />}
      />
    </SafeAreaView>
  );
}
