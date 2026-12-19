export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
    readonly field?: string | null
  ) {
    super(message);
  }
}

type Request = { accessToken?: string; method?: 'POST' | 'DELETE' | 'PUT'; body?: unknown; version?: number };

export function monthlyApi(origin: string, month: string, local = false) {
  return async function request<T>(path: string, { method, body, version, accessToken }: Request = {}): Promise<T> {
    if (!origin && typeof window === 'undefined') throw new Error('API 연결 설정을 확인해 주세요.');
    if (accessToken !== undefined &&
      (!accessToken.trim() || !path.startsWith('/calendar/google') || (!local && !/^https:\/\//i.test(origin)))) {
      throw new Error('Google 캘린더 연결에는 HTTPS 서버가 필요해요.');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(origin.replace(/\/+$/, '') + '/api/v1/months/' + month + path, {
        method: method ?? 'GET',
        signal: controller.signal,
        ...(accessToken && { redirect: 'error' as const }),
        headers: {
          Accept: 'application/json',
          ...(accessToken && { Authorization: 'Bearer ' + accessToken }),
          ...(local && { 'X-MoneyPlan-Client': 'dev' }),
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
          ...(version !== undefined && { 'X-Plan-Version': String(version) }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new ApiError(data?.message || '요청을 처리하지 못했어요.', data?.code, response.status, data?.field);
      }
      return data as T;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('서버에 연결할 수 없어요. 네트워크와 연결 설정을 확인해 주세요.', 'NETWORK', 0);
    } finally {
      clearTimeout(timer);
    }
  };
}
export type RequestMonth = ReturnType<typeof monthlyApi>;
