import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';

import { Icon } from '@/components/icon';
import { PrimaryButton, RadioCard, SCREEN_PADDING } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MOCK_SPENDING_FORM, NO_EVENT_ID } from '@/data/spending-mock';
import { won } from '@/utils/format';

const data = MOCK_SPENDING_FORM;

type Props = {
  visible: boolean;
  /** 입력 화면에서 이미 연결한 일정 id (없으면 null) */
  linkedEventId: string | null;
  /** 입력 화면의 현재 금액 */
  amount: number;
  onClose: () => void;
  /** "이 일정에 연결하기". 선택 안 함이면 null */
  onConfirm: (eventId: string | null) => void;
};

/** [시트] 연결할 일정. 기본 Modal로 아래에서 올라온다. */
export function EventSheet({ visible, linkedEventId, amount, onClose, onConfirm }: Props) {
  const insets = useSafeAreaInsets();
  const initial = linkedEventId ?? data.todayEventId;
  const [draft, setDraft] = useState(initial);

  // 열릴 때마다 선택 상태를 초기화 (렌더 중 이전 값 비교)
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) setDraft(initial);
  }

  const selectedEvent = data.events.find((e) => e.id === draft);
  const notice = !selectedEvent
    ? null
    : selectedEvent.expected == null
      ? `이 일정엔 예상 지출이 없어요. ${won(amount)}을 실제 지출로 기록해요.`
      : `예상 ${won(selectedEvent.expected)}과 비교해서 실제 지출 ${won(amount)}으로 기록해요.`;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>연결할 일정</Text>
              <Text style={styles.source}>{data.calendarSource}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="닫기">
              <Icon name={{ ios: 'xmark', android: 'close' }} size={20} color={Colors.text} />
            </Pressable>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            <RadioCard
              selected={draft === NO_EVENT_ID}
              title="선택 안 함"
              description="일정 없이 지출만 기록해요"
              onPress={() => setDraft(NO_EVENT_ID)}
            />
            {data.events.map((e) => (
              <RadioCard
                key={e.id}
                selected={draft === e.id}
                title={e.title}
                description={e.when}
                trailing={e.expected == null ? '예상 미입력' : `예상 ${won(e.expected)}`}
                onPress={() => setDraft(e.id)}
              />
            ))}
            {notice && (
              <View style={styles.notice}>
                <Text style={styles.noticeText}>{notice}</Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.button}>
            <PrimaryButton
              label="이 일정에 연결하기"
              onPress={() => onConfirm(draft === NO_EVENT_ID ? null : draft)}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: SCREEN_PADDING,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginTop: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 12,
  },
  headerText: {
    gap: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  source: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  list: {
    gap: 8,
    paddingBottom: 4,
  },
  notice: {
    marginTop: 4,
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
  },
  noticeText: {
    fontSize: 15,
    lineHeight: 21,
    color: Colors.text,
  },
  button: {
    paddingTop: 12,
  },
});
