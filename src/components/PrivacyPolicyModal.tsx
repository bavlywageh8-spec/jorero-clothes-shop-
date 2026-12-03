import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Language } from '../types';

interface PrivacyPolicyModalProps {
  open: boolean;
  initialTab?: 'privacy' | 'terms';
  lang: Language;
  onClose: () => void;
}

export function PrivacyPolicyModal({
  open,
  initialTab = 'privacy',
  lang,
  onClose,
}: PrivacyPolicyModalProps) {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>(initialTab);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={activeTab === 'privacy' ? 'Privacy Policy' : 'Terms and Conditions'}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 p-6 sm:p-8 space-y-5 max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('terms')}
              className={`pb-2 text-sm sm:text-base font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'terms'
                  ? 'border-[#C8A887] text-zinc-900 dark:text-zinc-50'
                  : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              {lang === 'en' ? 'Terms and conditions' : 'الشروط والأحكام'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('privacy')}
              className={`pb-2 text-sm sm:text-base font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'privacy'
                  ? 'border-[#C8A887] text-zinc-900 dark:text-zinc-50'
                  : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              {lang === 'en' ? 'Privacy policy' : 'سياسة الخصوصية'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal modal"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          {activeTab === 'privacy' ? (
            lang === 'en' ? (
              <>
                <p>
                  At <strong>jorero</strong>, we collect only the details necessary to process your
                  orders, maintain your customer account, and deliver garments reliably across Egypt.
                </p>
                <p>
                  <strong>Information We Use:</strong> Your name, email address, phone number, and
                  shipping address are used strictly for order fulfillment, courier coordination, and
                  customer support. Account passwords are encrypted using salted scrypt hashing.
                </p>
                <p>
                  <strong>Data Retention &amp; Rights:</strong> You may update your saved delivery
                  information at any time from your Profile workspace or request removal of your
                  profile details by contacting our support team.
                </p>
              </>
            ) : (
              <>
                <p>
                  في <strong>جوريرو</strong>، نجمع فقط البيانات اللازمة لمعالجة طلباتك وإدارة حسابك
                  وتوصيل المنتجات داخل مصر.
                </p>
                <p>
                  <strong>استخدام البيانات:</strong> يُستخدم اسمك وبريدك الإلكتروني ورقم هاتفك وعنوان
                  التوصيل فقط لتنفيذ الطلبات والتنسيق مع شركة الشحن وخدمة العملاء، مع تشفير كلمات
                  المرور بالكامل.
                </p>
                <p>
                  <strong>حقوقك:</strong> يمكنك تعديل بيانات التوصيل في أي وقت من صفحة ملفك الشخصي
                  أو طلب حذف بياناتك عبر فريق الدعم.
                </p>
              </>
            )
          ) : lang === 'en' ? (
            <>
              <p>
                Welcome to <strong>jorero</strong>. By browsing our catalog or placing an order, you
                agree to the following studio storefront terms.
              </p>
              <p>
                <strong>Orders &amp; Delivery:</strong> Orders are confirmed upon submission and
                dispatched across Egypt. Free shipping applies on orders meeting our promotional
                threshold, with Cash on Delivery and card checkout options supported.
              </p>
              <p>
                <strong>Returns &amp; Exchanges:</strong> Unworn garments with original tags may be
                returned or exchanged within 14 days of delivery through our customer support team.
              </p>
            </>
          ) : (
            <>
              <p>
                مرحباً بك في <strong>جوريرو</strong>. باستخدامك للمتجر أو إتمامك لأي طلب فإنك توافق
                على الشروط التالية.
              </p>
              <p>
                <strong>الطلبات والتوصيل:</strong> يتم تأكيد الطلب فور تسجيله وشحنه لجميع المحافظات
                في مصر، مع شحن مجاني للطلبات المؤهلة وخيار الدفع عند الاستلام أو بالبطاقة.
              </p>
              <p>
                <strong>الاسترجاع والاستبدال:</strong> يمكنك استرجاع أو استبدال القطع غير المستخدمة
                بحالتها الأصلية خلال ١٤ يوماً من تاريخ الاستلام عبر خدمة العملاء.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
