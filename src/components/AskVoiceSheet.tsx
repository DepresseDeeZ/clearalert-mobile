import React, { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { Mic, Send, Volume2, X } from 'lucide-react-native';
import { askAboutAlert } from '../lib/api';
import { HouseholdMember, Language } from '../lib/types';
import { COLORS, lineHeightFor, RADIUS, SPACE } from '../lib/theme';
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
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    transcript?: string;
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
      transcript: resp.transcript || clean,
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
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Mic size={20} color={COLORS.ink} strokeWidth={2} />
            <Text style={styles.headerTitle} allowFontScaling>
              Ask about this alert
            </Text>
          </View>
          <ScalePressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close questions">
            <X size={20} color={COLORS.ink} strokeWidth={2} />
          </ScalePressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={styles.helper} allowFontScaling>
            Answers come only from the official alert text and your household notes. If the alert does not say, ClearAlert tells you plainly.
          </Text>

          <View style={styles.inputRow}>
            <TextInput
              value={question}
              onChangeText={setQuestion}
              placeholder="Ask in English, Hindi, or German"
              placeholderTextColor={COLORS.inkMuted}
              style={styles.input}
              returnKeyType="send"
              onSubmitEditing={() => submitQuestion(question)}
            />
            <ScalePressable
              onPress={() => submitQuestion(question)}
              disabled={loading || !question.trim()}
              style={[styles.sendBtn, (!question.trim() || loading) && { opacity: 0.45 }]}
              accessibilityLabel="Send question"
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Send size={18} color="#FFFFFF" strokeWidth={2} />
              )}
            </ScalePressable>
          </View>

          <View style={styles.chipSection}>
            <Text style={styles.sectionLabel}>Try asking</Text>
            {SAMPLE_QUESTIONS.map((q) => (
              <ScalePressable key={q} onPress={() => submitQuestion(q)} style={styles.sampleRow}>
                <Text style={styles.sampleText} allowFontScaling>
                  {q}
                </Text>
              </ScalePressable>
            ))}
          </View>

          {result && (
            <View style={styles.answerBlock}>
              <Text style={styles.sectionLabel}>
                {result.grounded ? 'From the official alert' : 'Not covered by official text'}
              </Text>
              <Text
                style={[styles.answerText, { lineHeight: lineHeightFor(16, language) }]}
                allowFontScaling
              >
                {result.answer}
              </Text>
              {result.quote ? (
                <Text style={styles.quote} allowFontScaling>
                  Quote: "{result.quote}"
                </Text>
              ) : null}
              {result.note ? <Text style={styles.note}>{result.note}</Text> : null}

              <ScalePressable onPress={speakAnswer} style={styles.listenBtn}>
                <Volume2 size={16} color={COLORS.ink} strokeWidth={2} />
                <Text style={styles.listenText}>Read answer aloud</Text>
              </ScalePressable>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    backgroundColor: COLORS.surface,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
  },
  body: { padding: SPACE.xl, gap: SPACE.xl, paddingBottom: 40 },
  helper: { fontSize: 14, lineHeight: 20, color: COLORS.inkSecondary },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    minHeight: 48,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.button,
    paddingHorizontal: 14,
    fontSize: 15,
    color: COLORS.ink,
  },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSection: { gap: 2 },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  sampleRow: {
    minHeight: 48,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    paddingVertical: 10,
  },
  sampleText: { fontSize: 15, color: COLORS.official, fontWeight: '500' },
  answerBlock: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sheet,
    padding: SPACE.xl,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 10,
  },
  answerText: { fontSize: 16, fontWeight: '600', color: COLORS.ink },
  quote: { fontSize: 13, color: COLORS.inkSecondary, fontStyle: 'italic' },
  note: { fontSize: 12, color: COLORS.caution },
  listenBtn: {
    marginTop: 4,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.surfaceMuted,
  },
  listenText: { fontSize: 14, fontWeight: '600', color: COLORS.ink },
});
