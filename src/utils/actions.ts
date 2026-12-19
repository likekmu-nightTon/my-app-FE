import { Alert, Platform } from 'react-native';
import { messageFor } from '../data/month-store';

export function reportError(error: unknown) {
  const message = messageFor(error);
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert('확인해 주세요', message);
}

export function notify(message: string) {
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert(message);
}

// 기존 행의 추가 동작. 뒤로 가거나 닫으면 변경하지 않는다.
export function choose(title: string, options: string[]): Promise<number> {
  if (Platform.OS === 'web') {
    if (options.length === 1) return Promise.resolve(window.confirm(title + '\n' + options[0]) ? 0 : -1);
    const n = Number(window.prompt([title, ...options.map((x, i) => (i + 1) + '. ' + x)].join('\n')));
    return Promise.resolve(Number.isInteger(n) && n > 0 && n <= options.length ? n - 1 : -1);
  }
  return new Promise((resolve) => {
    const page = (start: number) => {
      const more = options.length - start > 2;
      Alert.alert(title, undefined, [
        { text: '취소', style: 'cancel', onPress: () => resolve(-1) },
        ...options.slice(start, start + (more ? 1 : 2)).map((text, i) => ({ text, onPress: () => resolve(start + i) })),
        ...(more ? [{ text: '다음 선택지', onPress: () => page(start + 1) }] : []),
      ], { cancelable: true, onDismiss: () => resolve(-1) });
    };
    page(0);
  });
}
