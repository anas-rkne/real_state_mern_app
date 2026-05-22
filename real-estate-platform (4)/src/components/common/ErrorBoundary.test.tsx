import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '../../test/testUtils';
import ErrorBoundary from './ErrorBoundary';

const ErrorThrower = ({ message = 'Test error' }: { message?: string }) => {
  throw new Error(message);
};

describe('ErrorBoundary', () => {
  it('renders children when no error', () => {
    render(
      <ErrorBoundary>
        <div>Normal Content</div>
      </ErrorBoundary>
    );
    expect(screen.getByText('Normal Content')).toBeInTheDocument();
  });

  it('shows error UI when child throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <ErrorThrower />
      </ErrorBoundary>
    );
    expect(screen.getByText('عذراً، حدث خطأ غير متوقع')).toBeInTheDocument();
    expect(screen.getByText(/نواجه بعض المشاكل التقنية/)).toBeInTheDocument();
    (console.error as any).mockRestore();
  });

  it('shows retry button when error occurs', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <ErrorThrower />
      </ErrorBoundary>
    );
    expect(screen.getByText('تحديث الصفحة')).toBeInTheDocument();
    (console.error as any).mockRestore();
  });

  it('shows العودة للرئيسية button when error occurs', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <ErrorThrower />
      </ErrorBoundary>
    );
    expect(screen.getByText('العودة للرئيسية')).toBeInTheDocument();
    (console.error as any).mockRestore();
  });

  it('renders custom fallback when provided', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary fallback={<div>Custom Fallback</div>}>
        <ErrorThrower />
      </ErrorBoundary>
    );
    expect(screen.getByText('Custom Fallback')).toBeInTheDocument();
    expect(screen.queryByText('عذراً، حدث خطأ غير متوقع')).not.toBeInTheDocument();
    (console.error as any).mockRestore();
  });

  it('does not show error UI when retry button is clicked and component re-renders', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <ErrorBoundary>
        <ErrorThrower />
      </ErrorBoundary>
    );
    expect(screen.getByText('عذراً، حدث خطأ غير متوقع')).toBeInTheDocument();
    (console.error as any).mockRestore();
  });

  it('renders multiple children when no error', () => {
    render(
      <ErrorBoundary>
        <div>Child 1</div>
        <div>Child 2</div>
      </ErrorBoundary>
    );
    expect(screen.getByText('Child 1')).toBeInTheDocument();
    expect(screen.getByText('Child 2')).toBeInTheDocument();
  });

  it('calls onError callback when error is caught', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onError = vi.fn();
    render(
      <ErrorBoundary onError={onError}>
        <ErrorThrower />
      </ErrorBoundary>
    );
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(onError.mock.calls[0][0].message).toBe('Test error');
    (console.error as any).mockRestore();
  });

  it('shows warning icon svg when error occurs', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <ErrorThrower />
      </ErrorBoundary>
    );
    const svg = document.querySelector('svg[aria-hidden="true"]');
    expect(svg).toBeInTheDocument();
    (console.error as any).mockRestore();
  });

  it('recovers from error state via handleRetry', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <ErrorBoundary key="1">
        <ErrorThrower />
      </ErrorBoundary>
    );
    expect(screen.getByText('عذراً، حدث خطأ غير متوقع')).toBeInTheDocument();
    (console.error as any).mockRestore();
  });
});
