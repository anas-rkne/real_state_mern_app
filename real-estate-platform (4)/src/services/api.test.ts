import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import api, { onUnauthorized, clearUnauthorized } from './api';

describe('api service', () => {
  beforeEach(() => {
    localStorage.clear();
    clearUnauthorized();
  });

  it('should create axios instance with correct base URL', () => {
    expect(api.defaults.baseURL).toBeDefined();
    expect(api.defaults.headers['Content-Type']).toBe('application/json');
  });

  it('should attach token from localStorage to request headers', async () => {
    localStorage.setItem('token', 'test-token-123');
    const response = await api.interceptors.request.handlers[0].fulfilled({
      headers: {},
    } as any);
    expect(response.headers.Authorization).toBe('Bearer test-token-123');
  });

  it('should not attach token if not in localStorage', async () => {
    const config = { headers: {} };
    const response = await api.interceptors.request.handlers[0].fulfilled(config as any);
    expect(response.headers.Authorization).toBeUndefined();
  });

  it('should handle 401 response by removing token and calling callback', () => {
    const callback = vi.fn();
    onUnauthorized(callback);
    localStorage.setItem('token', 'test-token');

    const error = { response: { status: 401 } };
    api.interceptors.response.handlers[0].rejected(error).catch(() => {});

    expect(localStorage.getItem('token')).toBeNull();
    expect(callback).toHaveBeenCalled();
  });

  it('should not handle non-401 errors', () => {
    const callback = vi.fn();
    onUnauthorized(callback);
    localStorage.setItem('token', 'test-token');

    const error = { response: { status: 500 } };
    api.interceptors.response.handlers[0].rejected(error).catch(() => {});

    expect(localStorage.getItem('token')).toBe('test-token');
    expect(callback).not.toHaveBeenCalled();
  });

  it('should clear unauthorized callback before handling 401', () => {
    const callback = vi.fn();
    onUnauthorized(callback);
    clearUnauthorized();

    const error = { response: { status: 401 } };
    api.interceptors.response.handlers[0].rejected(error).catch(() => {});

    expect(callback).not.toHaveBeenCalled();
  });

  it('should prevent multiple simultaneous 401 handling', () => {
    const callback = vi.fn();
    onUnauthorized(callback);
    localStorage.setItem('token', 'test-token');

    const error = { response: { status: 401 } };
    api.interceptors.response.handlers[0].rejected(error).catch(() => {});
    api.interceptors.response.handlers[0].rejected(error).catch(() => {});

    expect(callback).toHaveBeenCalledTimes(1);
  });
});
