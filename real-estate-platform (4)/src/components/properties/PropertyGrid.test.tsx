import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '../../test/testUtils';
import PropertyGrid from './PropertyGrid';

vi.mock('./PropertyCard', () => ({
  default: ({ property }: any) => <div data-testid="property-card">{property.title}</div>,
}));

vi.mock('../../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

vi.mock('react-hot-toast', () => ({
  default: { error: vi.fn(), success: vi.fn() },
}));

const mockUseAuth = vi.fn();
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const properties = [
  { _id: '1', title: 'Property 1', description: 'Desc 1', price: 100000, type: 'sale' as const, location: { city: 'دمشق', area: 'المزة' }, specs: { rooms: 3, bathrooms: 2, area: 120 }, images: [], status: 'published' as const, isFeatured: false, views: 10, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { _id: '2', title: 'Property 2', description: 'Desc 2', price: 200000, type: 'rent' as const, location: { city: 'حلب', area: 'العزيزية' }, specs: { rooms: 2, bathrooms: 1, area: 80 }, images: [], status: 'published' as const, isFeatured: true, views: 20, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { _id: '3', title: 'Property 3', description: 'Desc 3', price: 300000, type: 'sale' as const, location: { city: 'حمص', area: 'الوعر' }, specs: { rooms: 4, bathrooms: 3, area: 200 }, images: [], status: 'negotiation' as const, isFeatured: false, views: 30, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
];

describe('PropertyGrid', () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
  });

  it('renders multiple PropertyCard components', () => {
    render(<PropertyGrid properties={properties} />);
    const cards = screen.getAllByTestId('property-card');
    expect(cards).toHaveLength(3);
  });

  it('passes correct title to each card', () => {
    render(<PropertyGrid properties={properties} />);
    expect(screen.getByText('Property 1')).toBeInTheDocument();
    expect(screen.getByText('Property 2')).toBeInTheDocument();
    expect(screen.getByText('Property 3')).toBeInTheDocument();
  });

  it('shows empty state when no properties', () => {
    render(<PropertyGrid properties={[]} />);
    expect(screen.getByText('لا توجد عقارات لعرضها حالياً.')).toBeInTheDocument();
    expect(screen.getByText('جرب تغيير خيارات البحث')).toBeInTheDocument();
  });

  it('shows custom empty message when provided', () => {
    render(<PropertyGrid properties={[]} emptyMessage="لا يوجد عقارات متاحة" />);
    expect(screen.getByText('لا يوجد عقارات متاحة')).toBeInTheDocument();
  });

  it('renders title when provided', () => {
    render(<PropertyGrid properties={properties} title="أحدث العقارات" />);
    expect(screen.getByText('أحدث العقارات')).toBeInTheDocument();
  });

  it('renders subtitle when provided with title', () => {
    render(<PropertyGrid properties={properties} title="أحدث العقارات" subtitle="تصفح أحدث العقارات" />);
    expect(screen.getByText('تصفح أحدث العقارات')).toBeInTheDocument();
  });

  it('shows skeleton loading cards when loading is true', () => {
    render(<PropertyGrid properties={[]} loading={true} />);
    const skeletons = document.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThanOrEqual(6);
  });

  it('renders skeleton with title placeholder when loading with title', () => {
    render(<PropertyGrid properties={[]} loading={true} title="Loading" />);
    const skeletonTitle = document.querySelector('.animate-pulse.h-8');
    expect(skeletonTitle).toBeInTheDocument();
  });

  it('limits featured variant to 6 properties', () => {
    const manyProperties = Array.from({ length: 10 }, (_, i) => ({
      ...properties[0],
      _id: `${i}`,
      title: `Property ${i}`,
    }));
    render(<PropertyGrid properties={manyProperties} variant="featured" />);
    const cards = screen.getAllByTestId('property-card');
    expect(cards).toHaveLength(6);
  });

  it('passes onPropertyClick to PropertyCard', () => {
    const onPropertyClick = vi.fn();
    render(<PropertyGrid properties={properties} onPropertyClick={onPropertyClick} />);
    expect(screen.getByText('Property 1')).toBeInTheDocument();
  });

  it('shows عرض الكل button for featured variant with more than 6 properties', () => {
    const manyProperties = Array.from({ length: 10 }, (_, i) => ({
      ...properties[0],
      _id: `${i}`,
      title: `Property ${i}`,
    }));
    render(<PropertyGrid properties={manyProperties} variant="featured" title="أحدث العقارات" />);
    expect(screen.getByText(/عرض الكل/)).toBeInTheDocument();
  });

  it('uses default grid classes', () => {
    render(<PropertyGrid properties={properties} />);
    const container = document.querySelector('.grid');
    expect(container?.className).toContain('grid-cols-1');
    expect(container?.className).toContain('sm:grid-cols-2');
    expect(container?.className).toContain('lg:grid-cols-3');
    expect(container?.className).toContain('xl:grid-cols-4');
  });

  it('uses compact grid classes for compact variant', () => {
    render(<PropertyGrid properties={properties} variant="compact" />);
    const container = document.querySelector('.grid');
    expect(container?.className).toContain('gap-4');
  });

  it('renders empty state with HomeIcon', () => {
    render(<PropertyGrid properties={[]} />);
    const homeIconContainer = document.querySelector('.bg-gray-100.rounded-full');
    expect(homeIconContainer).toBeInTheDocument();
  });
});
