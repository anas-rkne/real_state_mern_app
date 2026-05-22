import { Component, ErrorInfo, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

// Component خارجي لاستخدام useNavigate
const ErrorFallbackActions = ({ onRetry, onGoHome }: { onRetry: () => void; onGoHome: () => void }) => {
  const navigate = useNavigate();
  
  return (
    <div className="flex flex-col gap-3">
      <button
        onClick={() => {
          onRetry();
          window.location.reload();
        }}
        className="w-full py-3 px-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all duration-200 shadow-sm hover:shadow-md"
      >
        تحديث الصفحة
      </button>
      <button
        onClick={() => {
          onGoHome();
          navigate('/');
        }}
        className="w-full py-3 px-4 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all duration-200"
      >
        العودة للرئيسية
      </button>
    </div>
  );
};

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('❌ ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
    
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // ✅ استخدم import.meta.env.DEV بدلاً من process.env
      const isDevelopment = import.meta.env.DEV;

      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4 rtl" dir="rtl">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center animate-in fade-in slide-up duration-300">
            
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg 
                className="w-10 h-10 text-red-600" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
                aria-hidden="true"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" 
                />
              </svg>
            </div>
            
            <h1 className="text-2xl font-bold text-gray-900 mb-3">
              عذراً، حدث خطأ غير متوقع
            </h1>
            
            <p className="text-gray-600 mb-6 leading-relaxed">
              نواجه بعض المشاكل التقنية. يرجى تحديث الصفحة أو المحاولة مرة أخرى لاحقاً.
            </p>
            
            <ErrorFallbackActions 
              onRetry={this.handleRetry} 
              onGoHome={this.handleRetry} 
            />
            
            {/* ✅ عرض تفاصيل الخطأ في وضع التطوير فقط باستخدام import.meta.env.DEV */}
            {isDevelopment && this.state.error && (
              <div className="mt-8 text-right">
                <details className="bg-gray-100 rounded-lg overflow-hidden">
                  <summary className="px-4 py-2 text-sm font-medium text-gray-700 cursor-pointer hover:bg-gray-200 transition-colors">
                    تفاصيل الخطأ للمطور
                  </summary>
                  <div className="p-4 overflow-auto max-h-64">
                    <p className="text-xs text-red-600 font-mono mb-2">
                      {this.state.error.toString()}
                    </p>
                    {this.state.errorInfo && (
                      <pre className="text-xs text-gray-600 font-mono whitespace-pre-wrap mt-2 border-t border-gray-200 pt-2">
                        {this.state.errorInfo.componentStack}
                      </pre>
                    )}
                  </div>
                </details>
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;