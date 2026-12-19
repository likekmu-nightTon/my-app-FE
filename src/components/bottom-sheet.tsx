import { useEffect, useRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SCREEN_PADDING } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';

type Props = {
  visible: boolean;
  /** 어두운 배경 / 안드로이드 뒤로가기로 닫을 때 */
  onClose: () => void;
  /** 시트가 완전히 닫힌 뒤(닫힘 애니메이션 끝) 호출. iOS는 Modal onDismiss, 그 외는 애니메이션 시간 후 */
  onDismiss?: () => void;
  children: ReactNode;
};

/** animationType="slide" 닫힘 시간(안드로이드·웹용 대기) */
const CLOSE_ANIMATION_MS = 350;

/**
 * 공통 바텀시트 틀. 기본 Modal로 아래에서 올라온다.
 * 반투명 배경(누르면 닫힘) + 위쪽만 둥근 흰 시트 + 회색 손잡이.
 * 키보드가 올라오면 시트 전체가 키보드 위로 밀려 올라간다.
 */
export function BottomSheet({ visible, onClose, onDismiss, children }: Props) {
  const insets = useSafeAreaInsets();

  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  // iOS 외: 열려 있다가 닫힌 경우에만, 닫힘 애니메이션이 끝난 뒤 호출
  const wasVisible = useRef(visible);
  useEffect(() => {
    const closed = wasVisible.current && !visible;
    wasVisible.current = visible;
    if (!closed || Platform.OS === 'ios') return;
    const timer = setTimeout(() => onDismissRef.current?.(), CLOSE_ANIMATION_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onDismiss={Platform.OS === 'ios' ? () => onDismissRef.current?.() : undefined}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.handle} />
          {children}
        </View>
      </KeyboardAvoidingView>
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
});
