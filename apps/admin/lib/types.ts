export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface HomepageSettings {
  heroVideoUrl: string | null;
  heroVideoPosterUrl: string | null;
  heroMobileVideoUrl: string | null;
  heroBackgroundImageUrl: string | null;
  heroMobileBackgroundImageUrl: string | null;
  heroShowcaseImages: string[];
  trendingSearches: string[];
  faqs: { question: string; answer: string }[];
  playStoreUrl: string | null;
  appStoreUrl: string | null;
  beyondTheMedalUrl: string | null;
  whatsappNumber: string | null;
  whatsappMessage: string | null;
}

export interface SizeGuideMeasurementPoint {
  letter: string;
  title: string;
  description: string;
}

export interface SizeGuideRow {
  size: string;
  chestMinCm: number;
  chestMaxCm: number;
  lengthCm: number;
}

export interface SizeGuide {
  title?: string;
  description?: string;
  measurementImage?: string;
  measurementGuide: SizeGuideMeasurementPoint[];
  sizeChart: SizeGuideRow[];
  footerNote?: string;
}

export interface Subcategory {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  icon?: string;
  category: string | { _id: string; name: string; slug: string };
  sizeGuide?: SizeGuide;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface Color {
  _id: string;
  name: string;
  slug: string;
  hex: string;
  isActive: boolean;
  createdAt: string;
}

export interface Asset {
  _id: string;
  name: string;
  url: string;
  key: string;
  contentType?: string;
  createdAt: string;
}

export interface BulkUploadResult {
  created: string[];
  skipped: { slug: string; reason: string }[];
  errors: { row: number; message: string }[];
}

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface Review {
  _id: string;
  product: string | { _id: string; name: string; slug: string };
  user?: string | { _id: string; name?: string; mobile: string };
  guestName?: string;
  /** Public name the customer chose on the storefront review form. */
  displayName?: string;
  rating: number;
  title?: string;
  body?: string;
  mediaUrls: string[];
  isVerifiedPurchase: boolean;
  helpfulVotes: number;
  status: ReviewStatus;
  rejectionReason?: string;
  createdAt: string;
}

export interface ProductVariant {
  sku: string;
  color: string;
  size: string;
  stock: number;
  basePrice: number;
  mrp?: number;
  images?: string[];
  isActive?: boolean;
}

export interface ProtectionStat {
  heading: string;
  subheading: string;
  percent?: number;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  sport: string;
  category: string;
  subcategory?: string;
  productType: string;
  description?: string;
  images?: string[];
  /** Finished card visual (background + product composited) used for product cards/listings — never the ones in `images`. */
  cardImage?: string;
  /** Competitor product photo, shown as the "before" side of the before/after comparison slider. */
  competitorImage?: string;
  materialAndPadding?: string;
  hygieneAndMaintenance?: string;
  protectionDescription?: string;
  protectionStats?: ProtectionStat[];
  variants: ProductVariant[];
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestseller: boolean;
  gift?: { enabled: boolean; minTier: RewardTier };
  avgRating: number;
  reviewCount: number;
  createdAt: string;
}

export type RewardTier = "prime" | "elite" | "gold";

export type OrderStatus =
  | "placed"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "cancelled";

export interface OrderItem {
  product: string;
  productName: string;
  variantSku: string;
  variantColor: string;
  variantSize: string;
  variantImage: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  /** Reward gift: ₹0 line paid for with `pointsCost` points. */
  isGift?: boolean;
  pointsCost?: number;
}

export interface AddressSnapshot {
  name: string;
  mobile: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  user?: { _id: string; name?: string; mobile: string; email?: string } | string;
  guestName?: string;
  guestMobile?: string;
  guestEmail?: string;
  items: OrderItem[];
  shippingAddress: AddressSnapshot;
  deliveryInstructions?: string;
  subtotal: number;
  deliveryCharge: number;
  couponCode?: string;
  couponDiscount: number;
  rewardPointsUsed?: number;
  rewardPointsEarned?: number;
  rewardTier?: RewardTier;
  total: number;
  payment: {
    merchantTxnNo?: string;
    txnID?: string;
    paymentID?: string;
    paymentMode?: string;
    status: PaymentStatus;
    paidAt?: string;
  };
  status: OrderStatus;
  statusHistory: { status: OrderStatus; timestamp: string; note?: string }[];
  trackingNumber?: string;
  courierPartner?: string;
  createdAt: string;
}

export interface Coupon {
  _id: string;
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount: number;
  perUserLimit: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
}

export interface Store {
  _id: string;
  city: string;
  name: string;
  address: string;
  hours?: string;
  phone?: string;
  image?: string;
  directionsUrl?: string;
  isHeadOffice?: boolean;
  sortOrder: number;
  isActive: boolean;
}

export interface GokaidoEvent {
  _id: string;
  name: string;
  slug: string;
  year: string;
  category?: string;
  about: string;
  dates?: string;
  place: string;
  sport: string;
  recognition?: string;
  hostedBy?: string;
  link?: string;
  images: string[];
  sortOrder: number;
  isActive: boolean;
}

export interface Reel {
  _id: string;
  title: string;
  videoUrl?: string;
  posterUrl?: string;
  instagramUrl?: string;
  /** Product id — the list endpoint returns it unpopulated. */
  product?: string;
  sortOrder: number;
  isActive: boolean;
}

export type FranchiseEnquiryStatus = "new" | "contacted" | "closed";

export type EnquiryForm = "franchise" | "contact";

export interface FranchiseEnquiry {
  _id: string;
  /** Absent on enquiries saved before the contact page's were told apart (→ franchise). */
  form?: EnquiryForm;
  name: string;
  email: string;
  phone: string;
  city: string;
  country?: string;
  businessName?: string;
  source?: string;
  message?: string;
  status: FranchiseEnquiryStatus;
  adminNotes?: string;
  createdAt: string;
}

export interface Customer {
  _id: string;
  name?: string;
  mobile?: string;
  email?: string;
  region?: string;
  language: string;
  rewardPoints: number;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  /** Paid orders only. */
  orders: number;
  spent: number;
  lastOrderAt?: string;
}

/** GET /api/admin/customers/:id → rewards (same shape as the storefront's /users/me/rewards). */
export interface CustomerRewards {
  balance: number;
  pending: number;
  expiringSoon: { points: number; expiresAt: string }[];
  membership: { tier: RewardTier; label: string; pointsPer1000: number; spend: number };
  rules: { expiringSoonDays: number; validityDays: number };
}

export interface CustomerRewardTransaction {
  _id: string;
  points: number;
  type: string;
  description: string;
  status?: "pending" | "available" | "void" | "expired" | "spent";
  remaining?: number;
  expiresAt?: string;
  balance: number;
  createdAt: string;
  order?: { _id: string; orderNumber: string };
  adjustedBy?: { _id: string; name?: string };
}

/** Things waiting on an admin — drives the sidebar badges. */
export interface AttentionCounts {
  toShip: number;
  pendingReviews: number;
  /** New enquiries from the franchise page. */
  newEnquiries: number;
  /** New enquiries from the contact page. */
  newContactEnquiries: number;
}

export type BlogLanguage = "en" | "hi" | "mr" | "ta";
export type Localized = Partial<Record<BlogLanguage, string>>;

export interface BlogPostListItem {
  _id: string;
  title: Localized;
  slug: string;
  featuredImage?: string;
  author: string;
  tags: string[];
  isPublished: boolean;
  publishedAt?: string;
  updatedAt: string;
}

export interface BlogPost extends BlogPostListItem {
  content: Localized;
  excerpt?: Localized;
  metaTitle?: Localized;
  metaDescription?: Localized;
  sport?: string;
}
