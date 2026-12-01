export interface Site {
  clinicName: string; tagline: string; email: string | null; phone: string | null; currency: string; timezone: string;
  whatsapp: { number: string; link: string } | null; social: Record<string, string>;
  heroHeading: string; heroSubtext: string; aboutText: string | null;
  vet: { name: string; title: string | null; bio: string | null; photoUrl: string | null; isIllustration: boolean };
  logoUrl: string | null;
  location: { label: string; address: string; latitude: number; longitude: number; zoom: number; isVerified: boolean };
  hours: { dayOfWeek: number; opensAt: string; closesAt: string; isClosed: boolean }[];
  holidays: { date: string; reason: string | null }[];
}
export interface Service { id: string; name: string; slug: string; description: string; price: number | null; currency: string; durationMinutes: number; bookable: boolean; imageUrl: string | null }
export interface Slot { startsAt: string; endsAt: string }
export interface BookingSummary { reference: string; status: string; startsAt: string; endsAt: string; service: string; petName: string; changeRequested: string | null; display: { date: string; time: string } }
export interface BlogSummary { title: string; slug: string; excerpt: string; publishedAt: string; category: string | null; coverUrl: string | null }
export interface BlogPost extends BlogSummary { content: string; seoTitle: string | null; seoDescription: string | null }
export interface Review { id: string; authorName: string; rating: number; body: string; verified: boolean; createdAt: string; isSample: boolean }
export interface Me { id: string; email: string; fullName: string; roles: string[]; permissions: string[] }
export interface Paged<T> { total: number; page: number; pageSize: number; items: T[] }
