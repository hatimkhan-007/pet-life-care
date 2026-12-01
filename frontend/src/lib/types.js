/**
 * Shapes returned by the API, documented as JSDoc typedefs (no runtime code).
 *
 * @typedef {Object} Site
 * @property {string} clinicName
 * @property {string} tagline
 * @property {string|null} email
 * @property {string|null} phone
 * @property {string} currency
 * @property {string} timezone
 * @property {{number: string, link: string}|null} whatsapp
 * @property {Object<string, string>} social
 * @property {string} heroHeading
 * @property {string} heroSubtext
 * @property {string|null} aboutText
 * @property {{name: string, title: string|null, bio: string|null, photoUrl: string|null, isIllustration: boolean}} vet
 * @property {string|null} logoUrl
 * @property {{label: string, address: string, latitude: number, longitude: number, zoom: number, isVerified: boolean}} location
 * @property {{dayOfWeek: number, opensAt: string, closesAt: string, isClosed: boolean}[]} hours
 * @property {{date: string, reason: string|null}[]} holidays
 *
 * @typedef {Object} Service
 * @property {string} id
 * @property {string} name
 * @property {string} slug
 * @property {string} description
 * @property {number|null} price
 * @property {string} currency
 * @property {number} durationMinutes
 * @property {boolean} bookable
 * @property {string|null} imageUrl
 *
 * @typedef {{startsAt: string, endsAt: string}} Slot
 *
 * @typedef {Object} BookingSummary
 * @property {string} reference
 * @property {string} status
 * @property {string} startsAt
 * @property {string} endsAt
 * @property {string} service
 * @property {string} petName
 * @property {string|null} changeRequested
 * @property {{date: string, time: string}} display
 *
 * @typedef {Object} BlogSummary
 * @property {string} title
 * @property {string} slug
 * @property {string} excerpt
 * @property {string} publishedAt
 * @property {string|null} category
 * @property {string|null} coverUrl
 *
 * @typedef {BlogSummary & {content: string, seoTitle: string|null, seoDescription: string|null}} BlogPost
 *
 * @typedef {Object} Review
 * @property {string} id
 * @property {string} authorName
 * @property {number} rating
 * @property {string} body
 * @property {boolean} verified
 * @property {string} createdAt
 * @property {boolean} isSample
 *
 * @typedef {{id: string, email: string, fullName: string, roles: string[], permissions: string[]}} Me
 * @typedef {{total: number, page: number, pageSize: number, items: any[]}} Paged
 */
export {};
