import { X } from 'lucide-react';
import { Language } from '../types';

interface PrivacyPolicyModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
}

export function PrivacyPolicyModal({ open, lang, onClose }: PrivacyPolicyModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy Policy"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 p-6 sm:p-8 space-y-5 max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-zinc-800 pb-4">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            {lang === 'en' ? 'Privacy Policy' : 'سياسة الخصوصية'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Privacy Policy"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          {lang === 'en' ? (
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
                information at any time from your Account workspace or request removal of your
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
                <strong>حقوقك:</strong> يمكنك تعديل بيانات التوصيل في أي وقت من صفحة حسابك الشخصي
                أو طلب حذف بياناتك عبر فريق الدعم.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
