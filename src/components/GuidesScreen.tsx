import React, { useMemo, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Check, ExternalLink, Layers, Send, ShieldAlert } from 'lucide-react-native';
import { SURVIVAL_GUIDES } from '../data/survivalLibrary';
import { askAboutAlert } from '../lib/api';
import { Language } from '../lib/types';
import { RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';
import { TourTarget } from '../lib/tourContext';

interface GuidesScreenProps {
  language: Language;
}

export const GuidesScreen: React.FC<GuidesScreenProps> = ({ language }) => {
  const c = usePalette();
  const [selectedIds, setSelectedIds] = useState<string[]>(['earthquake', 'tsunami']);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);

  const activeGuides = useMemo(() => {
    const list = SURVIVAL_GUIDES.filter((g) => selectedIds.includes(g.id));
    return list.length > 0 ? list : [SURVIVAL_GUIDES[0]];
  }, [selectedIds]);

  const merged = useMemo(() => {
    const uniq = (arr: string[]) => Array.from(new Set(arr));
    return {
      title: activeGuides.map((g) => g.title.replace(' (Readiness)', '')).join(' + '),
      hasDrill: activeGuides.some((g) => g.isDrill),
      isUnion: activeGuides.length > 1,
      first5: uniq(activeGuides.flatMap((g) => g.first5Minutes)),
      kit: uniq(activeGuides.flatMap((g) => g.kitPriorities)),
      avoid: uniq(activeGuides.flatMap((g) => g.avoid)),
      sources: uniq(activeGuides.map((g) => g.sourceTitle)),
    };
  }, [activeGuides]);

  const toggle = (id: string) => {
    setAnswer(null);
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.length === 1 ? prev : prev.filter((x) => x !== id);
      return [...prev, id];
    });
  };

  const handleAsk = async () => {
    if (!question.trim()) return;
    setAsking(true);
    setAnswer(null);
    const context = [
      `Scenario: ${merged.title}`,
      `Sources: ${merged.sources.join('; ')}`,
      `Steps: ${merged.first5.join(' ')}`,
      `Kit: ${merged.kit.join(', ')}`,
      `Avoid: ${merged.avoid.join(' ')}`,
    ].join('\n');
    const res = await askAboutAlert({
      question: question.trim(),
      officialText: context,
      title: merged.title,
      household: [],
      language,
    });
    setAnswer(res.answer);
    setAsking(false);
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: c.bg }]}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ gap: 4 }}>
        <Text style={[TYPE.title2, { color: c.label }]}>Crisis Guides</Text>
        <Text style={[TYPE.footnote, { color: c.labelSecondary }]}>
          Toggle multiple events to merge official FEMA, BBK, CDC, WHO, and ICRC steps.
        </Text>
      </View>

      {/* Compound Presets */}
      <TourTarget id="guides-union">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {[
            { label: 'Quake + Tsunami', ids: ['earthquake', 'tsunami'] },
            { label: 'Fire + Blackout', ids: ['wildfire', 'blackout'] },
            { label: 'Conflict + Outbreak', ids: ['conflict', 'outbreak'] },
            { label: 'Conflict + Zombie drill', ids: ['conflict', 'zombie-drill'] },
          ].map((p) => (
            <ScalePressable
              key={p.label}
              onPress={() => {
                setSelectedIds(p.ids);
                setAnswer(null);
              }}
              style={[styles.presetChip, { backgroundColor: c.surface, borderColor: c.separator }]}
            >
              <Layers size={12} color={c.labelSecondary} strokeWidth={2} />
              <Text style={[styles.presetText, { color: c.label }]}>{p.label}</Text>
            </ScalePressable>
          ))}
        </ScrollView>
      </TourTarget>

      {/* Toggle List */}
      <View style={[styles.group, { backgroundColor: c.surface }]}>
        {SURVIVAL_GUIDES.map((g, idx) => {
          const active = selectedIds.includes(g.id);
          return (
            <ScalePressable
              key={g.id}
              onPress={() => toggle(g.id)}
              style={[
                styles.guideRow,
                idx < SURVIVAL_GUIDES.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: c.separator,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[TYPE.subheadline, { fontWeight: '600', color: c.label }]}>
                  {g.title}
                </Text>
                <Text style={[TYPE.caption, { color: c.labelSecondary }]} numberOfLines={1}>
                  {g.sourceTitle}
                </Text>
              </View>
              <View
                style={[
                  styles.checkBox,
                  {
                    borderColor: active ? c.blue : c.separatorOpaque,
                    backgroundColor: active ? c.blue : 'transparent',
                  },
                ]}
              >
                {active && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
              </View>
            </ScalePressable>
          );
        })}
      </View>

      {/* Merged Union Output */}
      <View style={[styles.mergedCard, { backgroundColor: c.surface }]}>
        <View style={styles.badgeRow}>
          {merged.isUnion && (
            <View style={[styles.badge, { backgroundColor: c.redBg }]}>
              <Text style={[styles.badgeText, { color: c.red }]}>
                Union ({activeGuides.length} events)
              </Text>
            </View>
          )}
          {merged.hasDrill && (
            <View style={[styles.badge, { backgroundColor: c.orangeBg }]}>
              <ShieldAlert size={11} color={c.orange} strokeWidth={2.3} />
              <Text style={[styles.badgeText, { color: c.orange }]}>Includes drill</Text>
            </View>
          )}
        </View>

        <Text style={[TYPE.headline, { color: c.label, fontSize: 18 }]}>{merged.title}</Text>
        <ScalePressable
          onPress={() => Linking.openURL(activeGuides[0].sourceUrl)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
        >
          <Text style={[TYPE.caption, { color: c.blue, fontWeight: '600' }]}>
            {merged.sources.join(' · ')}
          </Text>
          <ExternalLink size={11} color={c.blue} />
        </ScalePressable>

        <View style={[styles.divider, { backgroundColor: c.separator }]} />

        <Text style={[styles.subHead, { color: c.label }]}>
          First 5 minutes ({merged.first5.length})
        </Text>
        {merged.first5.map((step, i) => (
          <Text key={i} style={[TYPE.footnote, { color: c.labelSecondary, lineHeight: 19 }]}>
            {i + 1}. {step}
          </Text>
        ))}

        <Text style={[styles.subHead, { color: c.label, marginTop: 8 }]}>
          Kit priorities ({merged.kit.length})
        </Text>
        {merged.kit.map((k, i) => (
          <Text key={i} style={[TYPE.footnote, { color: c.labelSecondary, lineHeight: 20 }]}>
            • {k}
          </Text>
        ))}

        <Text style={[styles.subHead, { color: c.red, marginTop: 8 }]}>Avoid</Text>
        {merged.avoid.map((a, i) => (
          <Text key={i} style={[TYPE.footnote, { color: c.labelSecondary, lineHeight: 19 }]}>
            • {a}
          </Text>
        ))}

        <View style={[styles.divider, { backgroundColor: c.separator }]} />

        <View style={styles.askRow}>
          <TextInput
            value={question}
            onChangeText={setQuestion}
            placeholder="Ask about this guide..."
            placeholderTextColor={c.labelTertiary}
            style={[styles.input, { backgroundColor: c.fill, color: c.label }]}
          />
          <ScalePressable
            onPress={handleAsk}
            style={[styles.askBtn, { backgroundColor: c.label }]}
          >
            <Send size={15} color={c.bg} strokeWidth={2.2} />
          </ScalePressable>
        </View>
        {asking && (
          <Text style={[TYPE.caption, { color: c.labelSecondary }]}>Checking official guide...</Text>
        )}
        {answer && (
          <View style={[styles.answerBox, { backgroundColor: c.fill }]}>
            <Text style={[TYPE.footnote, { color: c.label, lineHeight: 19 }]}>{answer}</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.md, paddingBottom: 156, gap: SPACE.lg },
  chipRow: { gap: 8, paddingVertical: 2 },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 34,
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  presetText: { fontSize: 12.5, fontWeight: '600' },
  group: { borderRadius: RADIUS.group, overflow: 'hidden' },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 12,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mergedCard: { borderRadius: RADIUS.group, padding: SPACE.lg, gap: 8 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 6 },
  subHead: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  askRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  input: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  askBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerBox: { borderRadius: 10, padding: 12, marginTop: 4 },
});
