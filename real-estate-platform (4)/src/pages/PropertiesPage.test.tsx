import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '../test/testUtils';
import PropertiesPage from './PropertiesPage';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    p: ({ children, ...props }: any) => <p {...props}>{children}</p>,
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
  default: ({ properties, loading }: any) => {
    if (loading) return <div data-testid="grid-loading">Loading...</div>;
    if (properties.length === 0) return <div data-testid="empty-state"><p>لا توجد عقارات</p></div>;
    return <div data-testid="property-grid">{properties.map((p: any) => <div key={p._id} data-testid="property-card">{p.title}</div>)}</div>;
  },
}));

vi.mock('../components/properties/PropertyMap', () => ({
  default: () => <div data-testid="property-map">Map View</div>,
}));

import api from '../services/api';

const mockProperties = {
  data: {
    success: true,
    data: [
      { _id: '1', title: 'شقة في دمشق', price: 150000000, type: 'sale', location: { city: 'دمشق', area: 'المزة' }, specs: { rooms: 3, bathrooms: 2, area: 150 }, images: ['img.jpg'], status: 'published', isFeatured: true, views: 100, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { _id: '2', title: 'فيلا في حلب', price: 250000000, type: 'sale', location: { city: 'حلب', area: 'العزيزية' }, specs: { rooms: 5, bathrooms: 3, area: 350 }, images: ['img2.jpg'], status: 'published', isFeatured: false, views: 50, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    ],
    total: 2,
  },
};

const mockFilterOptions = {
  data: {
    success: true,
    data: {
      cities: [{ name: 'دمشق' }, { name: 'حلب' }, { name: 'حمص' }],
      features: [{ name: 'شرفة' }, { name: 'مسبح' }],
    },
  },
};

describe('PropertiesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.get as any).mockImplementation((url: string) => {
      if (url.includes('/search/filters/options')) return Promise.resolve(mockFilterOptions);
      if (url.includes('/properties')) return Promise.resolve(mockProperties);
      return Promise.resolve({ data: { success: true, data: [] } });
    });
  });

  it('renders property listings', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      const cards = screen.getAllByTestId('property-card');
      expect(cards.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('has search/filter section with sidebar', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('تصفية النتائج')).toBeInTheDocument();
      expect(screen.getByText('مسح الفلاتر')).toBeInTheDocument();
    });
  });

  it('shows city filter in sidebar', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('المدينة')).toBeInTheDocument();
    });
  });

  it('shows city options in filter dropdown', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getAllByText('كل المدن').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('shows type filter with sale/rent options', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('النوع')).toBeInTheDocument();
      expect(screen.getByText('للبيع')).toBeInTheDocument();
      expect(screen.getByText('للإيجار')).toBeInTheDocument();
    });
  });

  it('shows price range filter', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('السعر (ل.س)')).toBeInTheDocument();
    });
  });

  it('shows area range filter', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('المساحة (م²)')).toBeInTheDocument();
    });
  });

  it('shows property results count', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument();
    });
  });

  it('has view mode toggle (list / map)', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('قائمة')).toBeInTheDocument();
      expect(screen.getByText('خريطة')).toBeInTheDocument();
    });
  });

  it('has sort dropdown', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('ترتيب:')).toBeInTheDocument();
    });
  });

  it('shows mobile filter button', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('الفلاتر')).toBeInTheDocument();
    });
  });

  it('shows page title العقارات', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('العقارات')).toBeInTheDocument();
    });
  });

  it('fetches filter options on mount', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/search/filters/options');
    });
  });

  it('fetches properties with parameters', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(expect.stringContaining('/properties?'));
    });
  });

  it('renders property titles from API', async () => {
    render(<PropertiesPage />);
    await waitFor(() => {
      expect(screen.getByText('شقة في دمشق')).toBeInTheDocument();
      expect(screen.getByText('فيلا في حلب')).toBeInTheDocument();
    });
  });
});
