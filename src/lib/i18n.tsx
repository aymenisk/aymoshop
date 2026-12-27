import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Lang = 'fr' | 'ar'

const dict = {
  fr: {
    home: 'Accueil',
    shop: 'Boutique',
    cart: 'Panier',
    categories: 'Catégories',
    all: 'Tout',
    heroKicker: 'Mode masculine',
    heroTitle: "L'élégance au masculin",
    heroText: 'Des pièces choisies avec soin, livrées partout en Algérie. Vous payez à la réception.',
    heroCta: 'Découvrir la collection',
    featured: 'Nos best-sellers',
    newArrivals: 'Nouveautés',
    seeAll: 'Voir tout',
    quality: 'Qualité garantie',
    qualityText: 'Tissus sélectionnés et finitions soignées',
    delivery: 'Livraison 58 wilayas',
    deliveryText: 'À domicile ou au bureau de livraison',
    cod: 'Paiement à la livraison',
    codText: 'Vous payez seulement à la réception',
    exchange: 'Échange facile',
    exchangeText: 'Taille pas bonne ? On vous l’échange',
    sortBy: 'Trier',
    sortNew: 'Nouveautés',
    sortPriceAsc: 'Prix croissant',
    sortPriceDesc: 'Prix décroissant',
    noProducts: 'Aucun produit pour le moment.',
    size: 'Taille',
    color: 'Couleur',
    quantity: 'Quantité',
    addToCart: 'Ajouter au panier',
    added: 'Ajouté ✓',
    outOfStock: 'Rupture de stock',
    chooseSize: 'Choisissez une taille',
    chooseColor: 'Choisissez une couleur',
    orderNow: 'Commander maintenant',
    orderFormTitle: 'Commandez maintenant — paiement à la livraison',
    fullName: 'Nom et prénom',
    phone: 'Téléphone',
    wilaya: 'Wilaya',
    chooseWilaya: 'Choisir la wilaya',
    commune: 'Commune',
    address: 'Adresse',
    note: 'Remarque (facultatif)',
    deliveryType: 'Mode de livraison',
    home_delivery: 'À domicile',
    desk_delivery: 'Bureau de livraison',
    unavailable: 'indisponible',
    subtotal: 'Sous-total',
    shipping: 'Livraison',
    total: 'Total',
    confirmOrder: 'Confirmer la commande',
    sending: 'Envoi…',
    emptyCart: 'Votre panier est vide.',
    continueShopping: 'Continuer mes achats',
    remove: 'Retirer',
    checkout: 'Finaliser la commande',
    thanksTitle: 'Merci pour votre commande !',
    thanksText: 'Nous vous appellerons très bientôt pour confirmer votre commande.',
    orderNumber: 'Numéro de commande',
    backHome: "Retour à l'accueil",
    footerText: 'Mode masculine — qualité garantie, livraison partout, meilleur prix.',
    contact: 'Contact',
    followUs: 'Suivez-nous',
    rights: 'Tous droits réservés.',
    errors: {
      invalid_name: 'Veuillez saisir votre nom complet.',
      invalid_phone: 'Numéro de téléphone invalide (ex : 0555 12 34 56).',
      invalid_commune: 'Veuillez saisir votre commune.',
      invalid_address: 'Veuillez saisir votre adresse.',
      invalid_wilaya: 'Veuillez choisir votre wilaya.',
      desk_unavailable: 'Le bureau de livraison n’est pas disponible dans cette wilaya.',
      out_of_stock: 'Un article n’est plus disponible dans cette quantité.',
      generic: 'Une erreur est survenue. Réessayez.',
    },
    off: 'Promo',
    related: 'Vous aimerez aussi',
    secureOrder: 'Commande 100% sécurisée — aucun paiement en ligne',
  },
  ar: {
    home: 'الرئيسية',
    shop: 'المتجر',
    cart: 'السلة',
    categories: 'الأقسام',
    all: 'الكل',
    heroKicker: 'موضة رجالية',
    heroTitle: 'الأناقة الرجالية',
    heroText: 'قطع مختارة بعناية، توصيل لكل ولايات الجزائر. الدفع عند الاستلام.',
    heroCta: 'اكتشف المجموعة',
    featured: 'الأكثر مبيعاً',
    newArrivals: 'وصل حديثاً',
    seeAll: 'شوف الكل',
    quality: 'جودة مضمونة',
    qualityText: 'أقمشة مختارة وخياطة متقنة',
    delivery: 'توصيل 58 ولاية',
    deliveryText: 'للدار ولا للمكتب',
    cod: 'الدفع عند الاستلام',
    codText: 'تخلص غير كي توصلك السلعة',
    exchange: 'تبديل ساهل',
    exchangeText: 'المقاس ما جاش؟ نبدلولك',
    sortBy: 'ترتيب',
    sortNew: 'الأحدث',
    sortPriceAsc: 'السعر: من الأرخص',
    sortPriceDesc: 'السعر: من الأغلى',
    noProducts: 'ماكاش منتجات حالياً.',
    size: 'المقاس',
    color: 'اللون',
    quantity: 'الكمية',
    addToCart: 'زيد للسلة',
    added: 'تزاد ✓',
    outOfStock: 'نفذ من المخزون',
    chooseSize: 'اختار المقاس',
    chooseColor: 'اختار اللون',
    orderNow: 'اطلب دروك',
    orderFormTitle: 'اطلب دروك — الدفع عند الاستلام',
    fullName: 'الاسم واللقب',
    phone: 'رقم الهاتف',
    wilaya: 'الولاية',
    chooseWilaya: 'اختار الولاية',
    commune: 'البلدية',
    address: 'العنوان',
    note: 'ملاحظة (اختياري)',
    deliveryType: 'نوع التوصيل',
    home_delivery: 'للدار',
    desk_delivery: 'للمكتب',
    unavailable: 'غير متوفر',
    subtotal: 'المجموع',
    shipping: 'التوصيل',
    total: 'المجموع الكلي',
    confirmOrder: 'أكّد الطلب',
    sending: 'جاري الإرسال…',
    emptyCart: 'السلة فارغة.',
    continueShopping: 'كمّل التسوق',
    remove: 'نحّي',
    checkout: 'كمّل الطلب',
    thanksTitle: 'شكراً على طلبك!',
    thanksText: 'راح نعيطولك قريب باش نأكدو الطلب.',
    orderNumber: 'رقم الطلب',
    backHome: 'رجوع للرئيسية',
    footerText: 'موضة رجالية — جودة مضمونة، توصيل لكل البلاد، أحسن سعر.',
    contact: 'اتصل بنا',
    followUs: 'تابعونا',
    rights: 'جميع الحقوق محفوظة.',
    errors: {
      invalid_name: 'دخّل الاسم واللقب.',
      invalid_phone: 'رقم الهاتف غالط (مثال: 0555 12 34 56).',
      invalid_commune: 'دخّل البلدية.',
      invalid_address: 'دخّل العنوان.',
      invalid_wilaya: 'اختار الولاية.',
      desk_unavailable: 'التوصيل للمكتب ماكانش في هاد الولاية.',
      out_of_stock: 'كاين منتج ما بقاش بهاد الكمية.',
      generic: 'صرا مشكل. عاود جرب.',
    },
    off: 'تخفيض',
    related: 'منتجات أخرى تعجبك',
    secureOrder: 'طلب آمن 100% — بلا دفع في الإنترنت',
  },
}

type Dict = (typeof dict)['fr']

type Ctx = { lang: Lang; t: Dict; setLang: (l: Lang) => void; pick: (fr: string, ar: string) => string }

const I18nContext = createContext<Ctx | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('aymo_lang') as Lang) || 'fr')

  useEffect(() => {
    localStorage.setItem('aymo_lang', lang)
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const value: Ctx = {
    lang,
    t: dict[lang],
    setLang,
    pick: (fr, ar) => (lang === 'ar' ? ar || fr : fr || ar),
  }
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n outside provider')
  return ctx
}

export function errorMessage(t: Dict, raw: string | undefined) {
  const code = (raw || '').split(':')[0] as keyof Dict['errors']
  return t.errors[code] ?? t.errors.generic
}
