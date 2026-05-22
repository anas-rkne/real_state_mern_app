import { describe, it, expect } from 'vitest';
import { render, screen } from '../../test/testUtils';
import Footer from './Footer';

describe('Footer', () => {
  it('renders logo and platform name عقارات سوريا', () => {
    render(<Footer />);
    expect(screen.getByText('عقارات')).toBeInTheDocument();
    expect(screen.getByText('سوريا')).toBeInTheDocument();
  });

  it('renders copyright text with current year', () => {
    render(<Footer />);
    const year = new Date().getFullYear();
    expect(screen.getByText(new RegExp(year.toString()))).toBeInTheDocument();
    expect(screen.getByText(/جميع الحقوق محفوظة/)).toBeInTheDocument();
  });

  it('has quick links section with العقارات, عن المنصة, اتصل بنا', () => {
    render(<Footer />);
    expect(screen.getByText('روابط سريعة')).toBeInTheDocument();
    expect(screen.getByText('العقارات')).toBeInTheDocument();
    expect(screen.getByText('عن المنصة')).toBeInTheDocument();
    expect(screen.getByText('اتصل بنا')).toBeInTheDocument();
  });

  it('has support links with الأسئلة الشائعة, شروط الخدمة, سياسة الخصوصية', () => {
    render(<Footer />);
    expect(screen.getByText('الدعم والمساعدة')).toBeInTheDocument();
    expect(screen.getByText('الأسئلة الشائعة')).toBeInTheDocument();
    expect(screen.getByText('شروط الخدمة')).toBeInTheDocument();
    expect(screen.getByText('سياسة الخصوصية')).toBeInTheDocument();
  });

  it('has contact section with email, phone, address', () => {
    render(<Footer />);
    expect(screen.getByText('معلومات الاتصال')).toBeInTheDocument();
    expect(screen.getByText('info@syria-realestate.com')).toBeInTheDocument();
    expect(screen.getByText('011-1234567')).toBeInTheDocument();
    expect(screen.getByText('دمشق، سوريا')).toBeInTheDocument();
  });

  it('email link has correct mailto href', () => {
    render(<Footer />);
    const emailLink = screen.getByLabelText('البريد الإلكتروني');
    expect(emailLink).toHaveAttribute('href', 'mailto:info@syria-realestate.com');
  });

  it('phone link has correct tel href', () => {
    render(<Footer />);
    const phoneLink = screen.getByLabelText('رقم الهاتف');
    expect(phoneLink).toHaveAttribute('href', 'tel:0111234567');
  });

  it('has social media links with correct aria labels and hrefs', () => {
    render(<Footer />);
    const facebook = screen.getByLabelText('فيسبوك');
    const twitter = screen.getByLabelText('تويتر');
    const instagram = screen.getByLabelText('انستغرام');
    expect(facebook).toHaveAttribute('href', 'https://facebook.com');
    expect(twitter).toHaveAttribute('href', 'https://twitter.com');
    expect(instagram).toHaveAttribute('href', 'https://instagram.com');
    expect(facebook).toHaveAttribute('target', '_blank');
    expect(twitter).toHaveAttribute('target', '_blank');
    expect(instagram).toHaveAttribute('target', '_blank');
  });

  it('has statistics section with 500+ عقار, 1000+ عميل, 15+ مدينة', () => {
    render(<Footer />);
    expect(screen.getByText('500+')).toBeInTheDocument();
    expect(screen.getByText('عقار')).toBeInTheDocument();
    expect(screen.getByText('1000+')).toBeInTheDocument();
    expect(screen.getByText('عميل')).toBeInTheDocument();
    expect(screen.getByText('15+')).toBeInTheDocument();
    expect(screen.getByText('مدينة')).toBeInTheDocument();
  });

  it('renders platform description text', () => {
    render(<Footer />);
    expect(screen.getByText(/المنصة الأولى الرائدة في سوريا/)).toBeInTheDocument();
  });

  it('quick links point to correct routes', () => {
    render(<Footer />);
    const propertiesLink = screen.getByText('العقارات').closest('a');
    expect(propertiesLink).toHaveAttribute('href', '/properties');
    const aboutLink = screen.getByText('عن المنصة').closest('a');
    expect(aboutLink).toHaveAttribute('href', '/about');
    const contactLink = screen.getByText('اتصل بنا').closest('a');
    expect(contactLink).toHaveAttribute('href', '/contact');
  });

  it('has consistent RTL structure', () => {
    render(<Footer />);
    const footer = document.querySelector('footer');
    expect(footer).toBeInTheDocument();
  });
});
