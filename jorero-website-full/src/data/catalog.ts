import { HeroSlide, Language, Product } from '../types';

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'mood-01',
    headline: {
      en: 'Wear your mood',
      ar: 'ارتدِ مزاجك',
    },
    subtitle: {
      en: 'Discover the latest fashion with JORERO',
      ar: 'اكتشف أحدث صيحات الأزياء مع جوريرو',
    },
    ctaLabel: {
      en: 'Shop Now',
      ar: 'تسوق الآن',
    },
    image: './src/assets/images/hero_jorero_editorial_1796321205709.jpg',
    targetFilter: 'all',
    imageFocusClass: 'object-cover object-center md:object-[70%_25%]',
  },
  {
    id: 'outerwear-02',
    headline: {
      en: 'Structured for contrast',
      ar: 'تصميم يجمع بين البساطة والقوة',
    },
    subtitle: {
      en: 'Weather-resistant twill outerwear engineered for daily movement',
      ar: 'ملابس خارجية مقاومة للعوامل الجوية بتفاصيل دقيقة للحركة اليومية',
    },
    ctaLabel: {
      en: 'Explore Outerwear',
      ar: 'استكشف الجواكيت',
    },
    image: './src/assets/images/product_utility_jacket_1796321205983.jpg',
    targetFilter: 'outerwear',
    imageFocusClass: 'object-cover object-center',
  },
  {
    id: 'fleece-03',
    headline: {
      en: 'Heavyweight essentials',
      ar: 'أساسيات قطنية فاخرة',
    },
    subtitle: {
      en: '480 GSM brushed organic fleece in obsidian and warm sand tones',
      ar: 'قطن عضوي ثقيل بوزن ٤٨٠ جرام بدرجات الأسود والرملي الدافئ',
    },
    ctaLabel: {
      en: 'View Hoodies',
      ar: 'عرض الهوديز',
    },
    image: './src/assets/images/product_oatmeal_hoodie_1796321207617.jpg',
    targetFilter: 'hoodies',
    imageFocusClass: 'object-cover object-center',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'jrr-hoodie-obsidian',
    slug: 'obsidian-heavyweight-hoodie',
    category: 'hoodies',
    audience: 'unisex',
    name: {
      en: 'Oversize Hoodie',
      ar: 'هودي أوبسيديان واسع',
    },
    material: {
      en: '480 GSM Organic Cotton',
      ar: 'قطن عضوي ٤٨٠ جرام',
    },
    description: {
      en: 'Cut in a relaxed boxy silhouette from dense double-brushed fleece with reinforced ribbing and tonal metal aglets.',
      ar: 'قصة مريحة وعصرية من القطن الثقيل الممشط مع أطراف محبوكة متينة وتفاصيل معدنية داكنة.',
    },
    fitNote: {
      en: 'Relaxed dropped shoulder fit. Take your true size.',
      ar: 'قصة واسعة قليلاً عند الكتف. اختر مقاسك المعتاد.',
    },
    priceEgp: 749,
    originalPriceEgp: 1099,
    discountPercent: 30,
    rating: 4.7,
    reviewsCount: 76,
    isNewArrival: false,
    isOffer: true,
    image: './src/assets/images/product_obsidian_hoodie_1796321206646.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colorName: {
      en: 'Obsidian Black',
      ar: 'أسود أوبسيديان',
    },
    colors: [
      { name: { en: 'Obsidian Black', ar: 'أسود' }, hex: '#141416' },
      { name: { en: 'Charcoal', ar: 'رمادي داكن' }, hex: '#4B4E54' },
      { name: { en: 'Warm Sand', ar: 'رملي' }, hex: '#C8A887' },
    ],
  },
  {
    id: 'jrr-tee-sand',
    slug: 'sand-boxy-essential-tee',
    category: 'tees',
    audience: 'men',
    name: {
      en: 'Classic Tee',
      ar: 'تيشيرت كلاسيكي رملي',
    },
    material: {
      en: '280 GSM Combed Jersey',
      ar: 'قطن جيرسيه ٢٨٠ جرام',
    },
    description: {
      en: 'Structured heavyweight jersey with a high-set ribbed collar and clean drape designed for standalone or layered wear.',
      ar: 'نسيج قطني متماسك بياقة عالية مريحة وانسيابية نظيفة مثالية للارتداء المنفرد أو تحت الجاكيت.',
    },
    fitNote: {
      en: 'Boxy tailored drape. True to size.',
      ar: 'قصة مستقيمة مريحة. مناسب للمقاس المعتاد.',
    },
    priceEgp: 299,
    originalPriceEgp: 599,
    discountPercent: 50,
    rating: 4.8,
    reviewsCount: 124,
    isNewArrival: false,
    isOffer: true,
    image: './src/assets/images/product_sand_tee_1796321206518.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colorName: {
      en: 'Beige',
      ar: 'بيج رملي',
    },
    colors: [
      { name: { en: 'Beige', ar: 'بيج' }, hex: '#C8A887' },
      { name: { en: 'Obsidian Black', ar: 'أسود' }, hex: '#141416' },
      { name: { en: 'Sage Olive', ar: 'زيتوني' }, hex: '#5D7052' },
    ],
  },
  {
    id: 'jrr-jacket-utility',
    slug: 'atelier-technical-jacket',
    category: 'outerwear',
    audience: 'men',
    name: {
      en: 'Premium Jacket',
      ar: 'جاكيت بريميوم',
    },
    material: {
      en: 'Water-Repellent Twill',
      ar: 'نسيج تويل مقاوم للماء',
    },
    description: {
      en: 'A premium jacket with modern design, structured tailoring, concealed chest pocket, and articulated cuffs, perfect for any occasion.',
      ar: 'جاكيت عصري بتصميم متقن وجيب صدري مخفي وأكمام مفصلة للحماية والأناقة في كل مناسبة.',
    },
    fitNote: {
      en: 'Tailored layering cut. Fits smoothly over hoodies.',
      ar: 'مصمم للارتداء فوق الهودي أو التيشيرت بسلاسة.',
    },
    priceEgp: 899,
    originalPriceEgp: 1200,
    discountPercent: 25,
    rating: 4.9,
    reviewsCount: 98,
    isNewArrival: false,
    isOffer: true,
    image: './src/assets/images/product_utility_jacket_1796321205983.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colorName: {
      en: 'Black',
      ar: 'أسود',
    },
    colors: [
      { name: { en: 'Black', ar: 'أسود' }, hex: '#141416' },
      { name: { en: 'Slate Gray', ar: 'رمادي' }, hex: '#52525B' },
      { name: { en: 'Sandstone', ar: 'رملي' }, hex: '#A8947C' },
    ],
  },
  {
    id: 'jrr-hoodie-oatmeal',
    slug: 'oatmeal-fleece-hoodie',
    category: 'hoodies',
    audience: 'women',
    name: {
      en: 'Oatmeal Fleece Hoodie',
      ar: 'هودي صوف شوفاني',
    },
    material: {
      en: 'Brushed Heavy Fleece',
      ar: 'فليس ثقيل ناعم',
    },
    description: {
      en: 'Plush micro-sheared fleece in a warm oatmeal tone with double-lined structured hood and clean kangaroo pocket.',
      ar: 'صوف قطني فائق النعومة بلون الشوفان الدافئ مع غطاء رأس مبطن وجيب أمامي أنيق.',
    },
    fitNote: {
      en: 'Relaxed studio fit. Pre-shrunk finish.',
      ar: 'قصة مريحة مع معالجة ضد الانكماش.',
    },
    priceEgp: 1120,
    originalPriceEgp: 1599,
    discountPercent: 30,
    rating: 4.8,
    reviewsCount: 64,
    isNewArrival: false,
    isOffer: true,
    image: './src/assets/images/product_oatmeal_hoodie_1796321207617.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colorName: {
      en: 'Oatmeal Cream',
      ar: 'كريمي شوفاني',
    },
    colors: [
      { name: { en: 'Oatmeal Cream', ar: 'كريمي' }, hex: '#E6DEC8' },
      { name: { en: 'Obsidian Black', ar: 'أسود' }, hex: '#141416' },
      { name: { en: 'Olive Moss', ar: 'زيتوني' }, hex: '#637357' },
    ],
  },
];

export const UI_COPY: Record<
  Language,
  {
    nav: {
      home: string;
      shop: string;
      categories: string;
      offers: string;
    };
    trust: {
      shippingTitle: string;
      shippingSub: string;
      returnsTitle: string;
      returnsSub: string;
      paymentTitle: string;
      paymentSub: string;
    };
    catalog: {
      newArrivals: string;
      categoryTitle: string;
      viewAll: string;
      all: string;
      hoodies: string;
      tees: string;
      outerwear: string;
      offers: string;
      sortFeatured: string;
      sortLowHigh: string;
      sortHighLow: string;
      quickAdd: string;
      addedToast: string;
      emptySearch: string;
      resetFilters: string;
    };
    sections: {
      offerKicker: string;
      offerTitle: string;
      offerDesc: string;
      offerBtn: string;
      offerApplied: string;
      accountKicker: string;
      accountTitle: string;
      accountDesc: string;
      accountLoginBtn: string;
      accountViewBtn: string;
    };
    cart: {
      title: string;
      empty: string;
      continueShopping: string;
      freeShippingUnlocked: string;
      freeShippingAway: string;
      promoLabel: string;
      promoApply: string;
      promoInvalid: string;
      subtotal: string;
      discount: string;
      shipping: string;
      free: string;
      total: string;
      checkoutBtn: string;
      placeOrderBtn: string;
      backToBag: string;
      fullName: string;
      phone: string;
      address: string;
      paymentMethod: string;
      cod: string;
      card: string;
      orderConfirmed: string;
      viewOrdersBtn: string;
    };
    wishlist: {
      title: string;
      empty: string;
      moveToBag: string;
    };
    search: {
      placeholder: string;
      close: string;
    };
    pdp: {
      selectSize: string;
      addToBag: string;
      saveWishlist: string;
      savedWishlist: string;
      fitNotes: string;
      color: string;
    };
    footer: {
      tagline: string;
      rights: string;
      privacy: string;
      terms: string;
    };
  }
> = {
  en: {
    nav: {
      home: 'Home',
      shop: 'Shop',
      categories: 'Categories',
      offers: 'Offers',
    },
    trust: {
      shippingTitle: 'Free Shipping',
      shippingSub: 'On orders over 1000 EGP',
      returnsTitle: 'Easy Returns',
      returnsSub: 'Within 14 days',
      paymentTitle: 'Secure Payment',
      paymentSub: '100% Secure',
    },
    catalog: {
      newArrivals: 'New Arrivals',
      categoryTitle: 'Category',
      viewAll: 'View All',
      all: 'All',
      hoodies: 'Hoodies',
      tees: 'Tees',
      outerwear: 'Outerwear',
      offers: 'Offers',
      sortFeatured: 'Featured',
      sortLowHigh: 'Price: Low to High',
      sortHighLow: 'Price: High to Low',
      quickAdd: 'Quick add size',
      addedToast: 'Added to bag',
      emptySearch: 'No pieces match your current search or filter.',
      resetFilters: 'Show all pieces',
    },
    sections: {
      offerKicker: 'Seasonal Studio Bundle',
      offerTitle: '15% off with code MOOD15',
      offerDesc:
        'Apply code MOOD15 on any bag containing seasonal essentials, including outerwear and heavyweight fleece.',
      offerBtn: 'Apply MOOD15 to Bag',
      offerApplied: 'MOOD15 Active in Bag',
      accountKicker: 'Personal Studio Account',
      accountTitle: 'Your jorero account',
      accountDesc:
        'Sign in or create an account to save your delivery details, manage preferences, and inspect your order history.',
      accountLoginBtn: 'Sign In / Create Account',
      accountViewBtn: 'Open My Account',
    },
    cart: {
      title: 'Your Cart',
      empty: 'Your shopping bag is currently empty.',
      continueShopping: 'Explore New Arrivals',
      freeShippingUnlocked: 'Free shipping unlocked on this order.',
      freeShippingAway: 'away from free shipping.',
      promoLabel: 'Promo code (MOOD15)',
      promoApply: 'Apply',
      promoInvalid: 'Enter MOOD15 for 15% seasonal savings.',
      subtotal: 'Subtotal',
      discount: 'Discount (15%)',
      shipping: 'Shipping',
      free: 'Free',
      total: 'Total',
      checkoutBtn: 'Proceed to Checkout',
      placeOrderBtn: 'Confirm Order',
      backToBag: 'Back to Bag',
      fullName: 'Full Name',
      phone: 'Phone Number',
      address: 'Delivery Address',
      paymentMethod: 'Payment Method',
      cod: 'Cash on Delivery',
      card: 'Card at Checkout',
      orderConfirmed: 'Confirmed — Preparing Shipment',
      viewOrdersBtn: 'View in Account',
    },
    wishlist: {
      title: 'Saved Pieces',
      empty: 'No pieces saved to your wishlist yet.',
      moveToBag: 'Add to Bag',
    },
    search: {
      placeholder: 'Search hoodies, tees, jackets, or materials...',
      close: 'Close',
    },
    pdp: {
      selectSize: 'Size',
      addToBag: 'Add to Cart',
      saveWishlist: 'Add to Wishlist',
      savedWishlist: 'Saved in Wishlist',
      fitNotes: 'Fit & Care',
      color: 'Color',
    },
    footer: {
      tagline: 'Minimalist studio essentials designed for calm contrast.',
      rights: '© 2026 jorero. All rights reserved.',
      privacy: 'Privacy policy',
      terms: 'Terms and conditions',
    },
  },
  ar: {
    nav: {
      home: 'الرئيسية',
      shop: 'تسوق',
      categories: 'الفئات',
      offers: 'العروض',
    },
    trust: {
      shippingTitle: 'شحن مجاني',
      shippingSub: 'للطلبات فوق ١٠٠٠ جنيه',
      returnsTitle: 'استرجاع سهل',
      returnsSub: 'خلال ١٤ يوم',
      paymentTitle: 'دفع آمن',
      paymentSub: 'آمن ١٠٠٪',
    },
    catalog: {
      newArrivals: 'وصل حديثاً',
      categoryTitle: 'الفئات',
      viewAll: 'عرض الكل',
      all: 'الكل',
      hoodies: 'هوديز',
      tees: 'تيشيرتات',
      outerwear: 'جواكيت',
      offers: 'العروض',
      sortFeatured: 'المميزة',
      sortLowHigh: 'السعر: الأقل للأعلى',
      sortHighLow: 'السعر: الأعلى للأقل',
      quickAdd: 'إضافة سريعة',
      addedToast: 'تمت الإضافة للحقيبة',
      emptySearch: 'لا توجد قطع تطابق بحثك الحالي.',
      resetFilters: 'عرض جميع القطع',
    },
    sections: {
      offerKicker: 'عرض الموسم',
      offerTitle: 'خصم ١٥٪ باستخدام كود MOOD15',
      offerDesc:
        'استخدم كود MOOD15 على مشترياتك من التشكيلة الجديدة بما في ذلك الجواكيت والهوديز القطنية.',
      offerBtn: 'تفعيل كود MOOD15',
      offerApplied: 'كود MOOD15 مُفعّل',
      accountKicker: 'حسابك الشخصي',
      accountTitle: 'حساب جوريرو',
      accountDesc:
        'سجل الدخول أو أنشئ حساباً لحفظ عنوان التوصيل وإدارة ملفك الشخصي ومراجعة طلباتك.',
      accountLoginBtn: 'تسجيل الدخول / إنشاء حساب',
      accountViewBtn: 'عرض حسابي',
    },
    cart: {
      title: 'حقيبة التسوق',
      empty: 'حقيبة التسوق فارغة حالياً.',
      continueShopping: 'تصفح التشكيلة الجديدة',
      freeShippingUnlocked: 'تم تفعيل الشحن المجاني لهذا الطلب.',
      freeShippingAway: 'متبقي للشحن المجاني.',
      promoLabel: 'كود الخصم (MOOD15)',
      promoApply: 'تطبيق',
      promoInvalid: 'أدخل MOOD15 للحصول على خصم ١٥٪.',
      subtotal: 'المجموع الفرعي',
      discount: 'الخصم (١٥٪)',
      shipping: 'الشحن',
      free: 'مجاني',
      total: 'الإجمالي',
      checkoutBtn: 'إتمام الشراء',
      placeOrderBtn: 'تأكيد الطلب',
      backToBag: 'العودة للحقيبة',
      fullName: 'الاسم الكامل',
      phone: 'رقم الهاتف',
      address: 'عنوان التوصيل',
      paymentMethod: 'طريقة الدفع',
      cod: 'الدفع عند الاستلام',
      card: 'الدفع بالبطاقة',
      orderConfirmed: 'تم التأكيد — جاري تجهيز الشحنة',
      viewOrdersBtn: 'عرض في حسابي',
    },
    wishlist: {
      title: 'المفضلة',
      empty: 'لم تقم بحفظ أي قطع في المفضلة بعد.',
      moveToBag: 'أضف للحقيبة',
    },
    search: {
      placeholder: 'ابحث عن هودي، تيشيرت، جاكيت أو خامة...',
      close: 'إغلاق',
    },
    pdp: {
      selectSize: 'المقاس',
      addToBag: 'أضف إلى السلة',
      saveWishlist: 'حفظ في المفضلة',
      savedWishlist: 'محفوظ في المفضلة',
      fitNotes: 'المقاس والعناية',
      color: 'اللون',
    },
    footer: {
      tagline: 'أساسيات أزياء بسيطة بتفاصيل دقيقة وتوازن هادئ.',
      rights: '© ٢٠٢٦ جوريرو. جميع الحقوق محفوظة.',
      privacy: 'سياسة الخصوصية',
      terms: 'الشروط والأحكام',
    },
  },
};

export function formatEgp(amount: number, lang: Language): string {
  const formatted = new Intl.NumberFormat('en-US').format(amount);
  return lang === 'ar' ? `${formatted} ج.م` : `${formatted} EGP`;
}

/**
 * Product images saved by the server can start with "/src/..." which breaks on static
 * hosting under a sub-path (such as GitHub Pages project sites). Make them relative.
 */
export function resolveImageUrl(src: string): string {
  if (typeof src === 'string' && src.startsWith('/src/')) return `.${src}`;
  return src;
}

export function normalizeProducts(list: Product[]): Product[] {
  return list.map((p) => ({ ...p, image: resolveImageUrl(p.image) }));
}
