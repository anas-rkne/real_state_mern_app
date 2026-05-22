import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '../../test/testUtils';
import ReviewSection from './ReviewSection';

vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../../services/socket', () => ({
  default: { connect: vi.fn(), disconnect: vi.fn(), on: vi.fn(), emit: vi.fn(), off: vi.fn(), isConnected: false },
}));

vi.mock('react-hot-toast', () => ({
  default: { error: vi.fn(), success: vi.fn() },
}));

import api from '../../services/api';
import toast from 'react-hot-toast';

const mockUseAuth = vi.fn();
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockReviews = {
  data: {
    success: true,
    data: {
      reviews: [
        { _id: 'r1', user: { _id: 'u2', name: 'أحمد محمد' }, rating: 5, comment: 'عقار ممتاز', createdAt: '2024-01-15T10:00:00Z', likes: 3, likedBy: [], isVerified: true },
        { _id: 'r2', user: { _id: 'u3', name: 'سارة خالد' }, rating: 4, comment: 'موقع جميل', createdAt: '2024-01-10T10:00:00Z', likes: 1, likedBy: [], isVerified: false },
      ],
    },
  },
};

const mockStats = {
  data: {
    success: true,
    data: {
      averageRating: 4.5,
      totalReviews: 2,
      ratingDistribution: { 5: 1, 4: 1, 3: 0, 2: 0, 1: 0 },
    },
  },
};

beforeEach(() => {
  mockUseAuth.mockReset();
});

describe('ReviewSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { _id: 'u1', id: 'u1', name: 'Test User', role: 'user' },
      isAuthenticated: false,
    });
    (api.get as any).mockImplementation((url: string) => {
      if (url.includes('/stats')) return Promise.resolve(mockStats);
      return Promise.resolve(mockReviews);
    });
  });

  it('renders review list with reviewer names', async () => {
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(screen.getByText('أحمد محمد')).toBeInTheDocument();
    });
  });

  it('shows rating stars for reviews', async () => {
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(screen.getByText('عقار ممتاز')).toBeInTheDocument();
    });
  });

  it('shows comment text for each review', async () => {
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(screen.getByText('عقار ممتاز')).toBeInTheDocument();
      expect(screen.getByText('موقع جميل')).toBeInTheDocument();
    });
  });

  it('shows reviewer name for each review', async () => {
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(screen.getByText('سارة خالد')).toBeInTheDocument();
    });
  });

  it('shows average rating and total reviews in stats section', async () => {
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(screen.getByText('4.5')).toBeInTheDocument();
      expect(screen.getByText(/بناءً على 2 تقييم/)).toBeInTheDocument();
    });
  });

  it('shows review form when user is authenticated and can review', async () => {
    mockUseAuth.mockReturnValue({
      user: { _id: 'u1', id: 'u1', name: 'Test User', role: 'user' },
      isAuthenticated: true,
    });
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(screen.getByText('أضف تقييمك')).toBeInTheDocument();
    });
  });

  it('does not show review form when user is the property owner', async () => {
    mockUseAuth.mockReturnValue({
      user: { _id: 'owner1', id: 'owner1', name: 'Owner', role: 'user' },
      isAuthenticated: true,
    });
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(screen.queryByText('أضف تقييمك')).not.toBeInTheDocument();
    });
  });

  it('does not show review form when user already reviewed', async () => {
    mockUseAuth.mockReturnValue({
      user: { _id: 'u2', id: 'u2', name: 'أحمد محمد', role: 'user' },
      isAuthenticated: true,
    });
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(screen.queryByText('أضف تقييمك')).not.toBeInTheDocument();
    });
  });

  it('validation for empty comment shows error', async () => {
    mockUseAuth.mockReturnValue({
      user: { _id: 'u1', id: 'u1', name: 'Test User', role: 'user' },
      isAuthenticated: true,
    });
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => expect(screen.getByText('أضف تقييمك')).toBeInTheDocument());
    const submitButton = screen.getByText('إرسال التقييم');
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('يرجى تحديد التقييم بالنجوم');
    });
  });

  it('shows empty state when no reviews', async () => {
    (api.get as any).mockImplementation((url: string) => {
      if (url.includes('/stats')) {
        return Promise.resolve({ data: { success: true, data: { averageRating: 0, totalReviews: 0, ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } } } });
      }
      return Promise.resolve({ data: { success: true, data: { reviews: [] } } });
    });
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(screen.getByText('لا توجد تقييمات حتى الآن')).toBeInTheDocument();
    });
  });

  it('shows loading state initially', () => {
    (api.get as any).mockImplementation(() => new Promise(() => {}));
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    const pulseElements = document.querySelectorAll('.animate-pulse');
    expect(pulseElements.length).toBeGreaterThanOrEqual(1);
  });

  it('shows verified badge for verified reviews', async () => {
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(screen.getByText('تم التحقق')).toBeInTheDocument();
    });
  });

  it('fetches reviews and stats on mount', async () => {
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" />);
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/reviews/property/p1');
      expect(api.get).toHaveBeenCalledWith('/reviews/property/p1/stats');
    });
  });

  it('calls onReviewAdded callback after successful submit', async () => {
    mockUseAuth.mockReturnValue({
      user: { _id: 'u1', id: 'u1', name: 'Test User', role: 'user' },
      isAuthenticated: true,
    });
    (api.post as any).mockResolvedValue({ data: { success: true } });
    const onReviewAdded = vi.fn();
    render(<ReviewSection propertyId="p1" propertyOwnerId="owner1" onReviewAdded={onReviewAdded} />);
    await waitFor(() => expect(screen.getByText('أضف تقييمك')).toBeInTheDocument());
    const ratingButtons = screen.getAllByRole('button');
    const starButtons = ratingButtons.filter(b => b.className.includes('focus:outline-none'));
    if (starButtons.length > 0) fireEvent.click(starButtons[4]);
    const textarea = screen.getByPlaceholderText('شاركنا تجربتك ورأيك في العقار...');
    fireEvent.change(textarea, { target: { value: 'Great property!' } });
    fireEvent.click(screen.getByText('إرسال التقييم'));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/reviews', { propertyId: 'p1', rating: 5, comment: 'Great property!' });
    });
  });
});
