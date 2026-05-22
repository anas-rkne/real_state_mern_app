import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '../test/testUtils';
import HomePage from './HomePage';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    p: ({ children, ...props }: any) => <p {...props}>{children}</p>,
    h1: ({ children, ...props }: any) => <h1 {...props}>{children}</h1>,
    span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

vi.mock('../services/socket', () => ({
  default: { connect: vi.fn(), disconnect: vi.fn(), on: vi.fn(), emit: vi.fn(), off: vi.fn(), isConnected: false },
}));

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  },
  onUnauthorized: vi.fn(),
  clearUnauthorized: vi.fn(),
}));

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('../components/properties/PropertyCard', () => ({
  default: ({ property }: any) => <div data-testid="property-card">{property.title}</div>,
}));

vi.mock('../components/properties/PropertyGrid', () => ({
  default: ({ properties, title, loading }: any) => {
    if (loading) return <div data-testid="grid-loading">Loading...</div>;
    return (
      <div data-testid="property-grid">
        {title && <h2>{title}</h2>}
        {properties.length === 0 ? <p>لا توجد عقارات حالياً</p> : properties.map((p: any) => <div key={p._id} data-testid="property-card">{p.title}</div>)}
      </div>
    );
  },
}));

import api from '../services/api';

const mockStats = { data: { success: true, data: { properties: 550, users: 1200, cities: 18 } } };
const mockProperties = { data: { success: true, data: [{ _id: '1', title: 'Property 1', price: 100000, type: 'sale', location: { city: 'دمشق', area: 'المزة' }, specs: { rooms: 3, bathrooms: 2, area: 120 }, images: ['img.jpg'], status: 'published', isFeatured: false, views: 10, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }] } };
const mockCities = { data: { success: true, data: [{ _id: 'c1', name: 'دمشق', nameAr: 'دمشق', propertyCount: 200, image: 'city.jpg' }] } };

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.get as any).mockImplementation((url: string) => {
      if (url.includes('/stats')) return Promise.resolve(mockStats);
      if (url.includes('/cities')) return Promise.resolve(mockCities);
      if (url.includes('/properties')) return Promise.resolve(mockProperties);
      return Promise.resolve({ data: { success: true, data: [] } });
    });
  });

  it('renders hero section with main heading', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText('اكتشف عقار أحلامك في سوريا')).toBeInTheDocument();
    });
  });

  it('shows search section with search input', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('ابحث عن مدينة، حي، أو نوع عقار...')).toBeInTheDocument();
    });
  });

  it('shows search type buttons (الكل, للبيع, للإيجار)', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText('الكل')).toBeInTheDocument();
      expect(screen.getByText('للبيع')).toBeInTheDocument();
      expect(screen.getByText('للإيجار')).toBeInTheDocument();
    });
  });

  it('shows featured properties section with heading', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText('أحدث العقارات')).toBeInTheDocument();
    });
  });

  it('shows property cards in grid', async () => {
    render(<HomePage />);
    await waitFor(() => {
      const cards = screen.getAllByTestId('property-card');
      expect(cards.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('shows statistics section with property count', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText(/٥٥٠|550/)).toBeInTheDocument();
    });
  });

  it('shows statistics users count', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText(/١٬٢٠٠|1[,.]?200/)).toBeInTheDocument();
    });
  });

  it('shows statistics cities count', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText(/١٨|18/)).toBeInTheDocument();
    });
  });

  it('shows CTA section with heading', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText('هل لديك عقار تريد بيعه أو تأجيره؟')).toBeInTheDocument();
    });
  });

  it('shows CTA buttons (أضف عقارك الآن مجاناً, إنشاء حساب جديد)', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText('أضف عقارك الآن مجاناً')).toBeInTheDocument();
      expect(screen.getByText('إنشاء حساب جديد')).toBeInTheDocument();
    });
  });

  it('shows featured cities section', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText('المدن المميزة')).toBeInTheDocument();
    });
  });

  it('shows platform description in hero paragraph', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText(/المنصة الأولى للبحث عن العقارات/)).toBeInTheDocument();
    });
  });

  it('shows "عرض الكل" link for properties', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText('عرض الكل')).toBeInTheDocument();
    });
  });

  it('fetches home data on mount', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/properties?status=published&limit=6&sort=-createdAt');
      expect(api.get).toHaveBeenCalledWith('/cities?limit=9&sort=-propertyCount');
      expect(api.get).toHaveBeenCalledWith('/properties/stats/public');
    });
  });

  it('shows stat card titles', async () => {
    render(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText('إجمالي العقارات')).toBeInTheDocument();
      expect(screen.getByText('المستخدمين النشطين')).toBeInTheDocument();
      expect(screen.getByText('المدن المغطاة')).toBeInTheDocument();
    });
  });
});
