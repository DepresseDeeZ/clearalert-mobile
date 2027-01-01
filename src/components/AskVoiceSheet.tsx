import React, { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { Send, Volume2 } from 'lucide-react-native';
import { askAboutAlert } from '../lib/api';
import { HouseholdMember, Language } from '../lib/types';
import { COPY } from '../lib/i18n';
import { lineHeightFor, RADIUS, SPACE, TYPE, usePalette } from '../lib/theme';
import { ScalePressable } from './ScalePressable';

interface AskVoiceSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  officialText: string;
  household: HouseholdMember[];
  language: Language;
}

const SAMPLE_QUESTIONS = [
  'Can Grandmother stay on the ground floor?',
  'Should we take our car right now?',
  'What will the exact water depth be at 3 AM?',
];

export const AskVoiceSheet: React.FC<AskVoiceSheetProps> = ({
  visible,
  onClose,
  title,
  officialText,
  household,
  language,
}) => {
  const c = usePalette();
  const t = COPY[language];
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    answer: string;
    grounded?: boolean;
    quote?: string;
    note?: string;
  } | null>(null);

  const submitQuestion = async (textToAsk: string) => {
    const clean = textToAsk.trim();
    if (!clean) return;
    setLoading(true);
    setQuestion(clean);
    const resp = await askAboutAlert({
      question: clean,
      officialText,
      title,
      household,
      language,
    });
    setResult({
      answer: resp.answer,
      grounded: resp.grounded,
      quote: resp.quote,
      note: resp.note,
    });
    setLoading(false);
  };

  const speakAnswer = () => {
    if (!result?.answer) return;
    const locale = language === 'hi' ? 'hi-IN' : language === 'de' ? 'de-DE' : 'en-US';
    Speech.stop();
    Speech.speak(result.answer, { language: locale, rate: 0.95 });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
        <View style={[styles.header, { borderBottomColor: c.separator, backgroundColor: c.surface }]}>
          <Text style={[TYPE.headline, { color: c.label }]}>{t.actions.askVoice}</Text>
          <ScalePressable onPress={onClose} style={styles.doneBtn}>
            <Text style={[TYPE.headline, { color: c.blue }]}>{t.actions.done}</Text>
          </ScalePressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={[TYPE.subheadline, { color: c.labelSecondary, lineHeight: 21 }]}>
            Answers come only from the official alert text and your household notes. If the alert does not say, ClearAlert tells you plainly.
          </Text>

          <View style={styles.inputRow}>
            <TextInput
              value={question}
              onChangeText={setQuestion}
              placeholder="Ask in English, Hindi, or German"
              placeholderTextColor={c.labelTertiary}
              style={[
                styles.input,
                { backgroundColor: c.surface, color: c.label, borderColor: c.separatorOpaque },
              ]}
              returnKeyType="send"
              onSubmitEditing={() => submitQuestion(question)}
            />
            <ScalePressable
              onPress={() => submitQuestion(question)}
              disabled={loading || !question.trim()}
              style={[
                styles.sendBtn,
                { backgroundColor: c.blue, opacity: loading || !question.trim() ? 0.45 : 1 },
              ]}
            >
              {loading ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Send size={18} color="#FFFFFF" />}
            </ScalePressable>
          </View>

          <View style={[styles.group, { backgroundColor: c.surface }]}>
            {SAMPLE_QUESTIONS.map((q, idx) => (
              <ScalePressable
                key={q}
                onPress={() => submitQuestion(q)}
                style={[
                  styles.sampleRow,
                  idx < SAMPLE_QUESTIONS.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: c.separator,
                  },
                ]}
              >
                <Text style={[TYPE.callout, { color: c.blue }]}>{q}</Text>
              </ScalePressable>
            ))}
          </View>

          {result && (
            <View style={[styles.answerCard, { backgroundColor: c.surface }]}>
              <Text style={[styles.eyebrow, { color: result.grounded ? c.green : c.orange }]}>
                {result.grounded ? 'FROM THE OFFICIAL ALERT' : 'NOT IN OFFICIAL TEXT'}
              </Text>
              <Text style={[TYPE.body, { color: c.label, lineHeight: lineHeightFor(17, language) }]}>
                {result.answer}
              </Text>
              {result.quote ? (
                <Text style={[TYPE.footnote, { color: c.labelSecondary, fontStyle: 'italic' }]}>
                  "{result.quote}"
                </Text>
              ) : null}
              {result.note ? (
                <Text style={[TYPE.footnote, { color: c.orange }]}>{result.note}</Text>
              ) : null}

              <ScalePressable onPress={speakAnswer} style={[styles.listenBtn, { backgroundColor: c.fill }]}>
                <Volume2 size={16} color={c.label} strokeWidth={2.1} />
                <Text style={[TYPE.subheadline, { fontWeight: '600', color: c.label }]}>
                  {t.actions.listen}
                </Text>
              </ScalePressable>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  doneBtn: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  body: { padding: SPACE.xl, gap: SPACE.lg, paddingBottom: 40 },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: RADIUS.button,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  sendBtn: { width: 48, height: 48, borderRadius: RADIUS.button, alignItems: 'center', justifyContent: 'center' },
  group: { borderRadius: RADIUS.group, overflow: 'hidden' },
  sampleRow: { minHeight: 48, justifyContent: 'center', paddingHorizontal: SPACE.lg, paddingVertical: 12 },
  answerCard: { borderRadius: RADIUS.group, padding: SPACE.lg, gap: 10 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  listenBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    minHeight: 40,
    borderRadius: 11,
    marginTop: 4,
  },
});
