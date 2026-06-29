import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { resilientFetch } from './client';

describe('resilientFetch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllTimers();
  });

  it('retries on 503 and returns 200 (GET)', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce({ status: 503, headers: new Headers() } as Response)
      .mockResolvedValueOnce({ status: 200, headers: new Headers() } as Response);

    const promise = resilientFetch('https://api.example.com/data', { method: 'GET' });

    // Fast-forward through the backoff timer
    await vi.runAllTimersAsync();

    const response = await promise;
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not retry POST on network error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(
      resilientFetch('https://api.example.com/data', { method: 'POST' })
    ).rejects.toThrow('Failed to fetch');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not retry PATCH on 500 error', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ status: 500, headers: new Headers() } as Response);

    const response = await resilientFetch('https://api.example.com/data', { method: 'PATCH' });

    expect(response.status).toBe(500);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('respects Retry-After header on 429 (GET)', async () => {
    const fetchMock = vi.mocked(fetch);
    const headers = new Headers();
    headers.set('retry-after', '2'); // 2 seconds

    fetchMock
      .mockResolvedValueOnce({ status: 429, headers } as Response)
      .mockResolvedValueOnce({ status: 200, headers: new Headers() } as Response);

    const promise = resilientFetch('https://api.example.com/data', { method: 'GET' });

    // Advance 1 second, should not have been called yet
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Advance remaining time
    await vi.advanceTimersByTimeAsync(1500);
    const response = await promise;
    
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('cancels immediately without infinite retry on AbortSignal', async () => {
    const fetchMock = vi.mocked(fetch);
    const controller = new AbortController();
    
    fetchMock.mockImplementationOnce(() => {
      return Promise.reject(new DOMException('Aborted', 'AbortError'));
    });

    controller.abort();

    await expect(
      resilientFetch('https://api.example.com/data', { 
        method: 'GET',
        signal: controller.signal
      })
    ).rejects.toThrow('Aborted');

    // Should only be called once, not retried because of abort error handling in sleep
    // Actually, sleep rejects on abort, which bubbles up and stops retries.
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
