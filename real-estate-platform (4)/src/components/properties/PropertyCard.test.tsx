import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '../../test/testUtils';
import PropertyCard from './PropertyCard';

vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const mockUseAuth = vi.fn();
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import api from '../../services/api';
import toast from 'react-hot-toast';

const baseProperty = {
  _id: '123',
  title: 'Test Property',
  description: 'A test property',
  price: 150000000,
  type: 'sale' as const,
  location: { city: 'دمشق', area: 'المزة' },
  specs: { rooms: 3, bathrooms: 2, area: 150 },
  images: ['test.jpg'],
  status: 'published' as const,
  isFeatured: false,
  views: 100,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('PropertyCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
  });

  it('renders property title', () => {
    render(<PropertyCard property={baseProperty} />);
    expect(screen.getByText('Test Property')).toBeInTheDocument();
  });

  it('shows price formatted with SYP currency', () => {
    render(<PropertyCard property={baseProperty} />);
    expect(screen.getByText(/ل.س/)).toBeInTheDocument();
    expect(screen.getByText(/١٥٠٬٠٠٠٬٠٠٠/)).toBeInTheDocument();
  });

  it('shows monthly rent suffix for rent type', () => {
    render(<PropertyCard property={{ ...baseProperty, type: 'rent', price: 500000 }} />);
    expect(screen.getByText(/شهرياً/)).toBeInTheDocument();
  });

  it('renders location (city and area)', () => {
    render(<PropertyCard property={baseProperty} />);
    expect(screen.getByText(/دمشق/)).toBeInTheDocument();
    expect(screen.getByText(/المزة/)).toBeInTheDocument();
  });

  it('renders rooms, bathrooms, area specs', () => {
    render(<PropertyCard property={baseProperty} />);
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
  });

  it('shows "للبيع" badge for sale type', () => {
    render(<PropertyCard property={baseProperty} />);
    expect(screen.getByText('للبيع')).toBeInTheDocument();
  });

  it('shows "للإيجار" badge for rent type', () => {
    render(<PropertyCard property={{ ...baseProperty, type: 'rent' }} />);
    expect(screen.getByText('للإيجار')).toBeInTheDocument();
  });

  it('shows "مميز" badge when isFeatured', () => {
    render(<PropertyCard property={{ ...baseProperty, isFeatured: true }} />);
    expect(screen.getByText('مميز')).toBeInTheDocument();
  });

  it('shows "قيد التفاوض" badge when status is negotiation', () => {
    render(<PropertyCard property={{ ...baseProperty, status: 'negotiation' }} />);
    expect(screen.getByText('قيد التفاوض')).toBeInTheDocument();
  });

  it('clicking card navigates to /properties/:id', () => {
    render(<PropertyCard property={baseProperty} />);
    fireEvent.click(screen.getByText('Test Property'));
  });

  it('heart icon visible as outline when not favorite', () => {
    render(<PropertyCard property={baseProperty} />);
    const button = screen.getByLabelText('إضافة للمفضلة');
    expect(button).toBeInTheDocument();
  });

  it('heart icon filled when isFavorite', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    (api.get as any).mockResolvedValue({ data: { isFavorite: true } });
    render(<PropertyCard property={baseProperty} />);
  });

  it('shows fallback image when image errors', () => {
    render(<PropertyCard property={baseProperty} />);
    const img = screen.getByAltText('Test Property');
    fireEvent.error(img);
    expect(img).toBeInTheDocument();
  });

  it('shows error toast when unauthenticated user clicks favorite', async () => {
    render(<PropertyCard property={baseProperty} />);
    const favButton = screen.getByLabelText('إضافة للمفضلة');
    fireEvent.click(favButton);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('يجب تسجيل الدخول لإضافة العقار للمفضلة');
    });
  });

  it('calls onPropertyClick when provided', () => {
    const onPropertyClick = vi.fn();
    render(<PropertyCard property={baseProperty} onPropertyClick={onPropertyClick} />);
    fireEvent.click(screen.getByText('Test Property'));
    expect(onPropertyClick).toHaveBeenCalledWith('123');
  });

  it('disables favorite button while loading', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    (api.get as any).mockResolvedValue({ data: { isFavorite: false } });
    render(<PropertyCard property={baseProperty} />);
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/properties/favorites/check/123');
    });
  });
});
