import React, { useState } from 'react';
import { Download, Monitor, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-2 rounded-lg border border-amber-300/30 bg-amber-400/15 px-3.5 py-2 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-400/25 focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-4 w-4 text-amber-300" />
        <span>تثبيت على ويندوز</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="flex items-center gap-2 rounded-lg border border-amber-200/15 bg-[#231528]/80 px-3.5 py-2 text-sm font-medium text-amber-100 transition-colors hover:bg-[#321f39] focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Monitor className="h-4 w-4 text-amber-300" />
        <span>تشغيل كتطبيق ويندوز</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-amber-200/20 bg-[#231528] p-6 text-right text-[#fef7ed] shadow-2xl">
            <h3 className="font-display text-lg font-bold text-amber-200">
              {isIOS ? 'التثبيت على الآيفون / الآيباد' : 'تشغيل اللعبة مباشرة على ويندوز'}
            </h3>
            {isIOS ? (
              <p className="mt-3 text-sm leading-relaxed text-amber-50/85">
                ١. اضغط على زر <strong>المشاركة (Share)</strong> في متصفح Safari.
                <br />
                ٢. اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-amber-50/85">
                <p>
                  <strong>الطريقة السريعة (تطبيق مستقل بدون إنترنت):</strong>
                  <br />
                  من شريط عنوان المتصفح (Chrome أو Edge) بالأعلى اضغط على أيقونة{' '}
                  <strong>التثبيت (Install)</strong> أو من القائمة اختر{' '}
                  <strong>التطبيقات ← تثبيت هذا الموقع كتطبيق</strong> ليظهر على سطح مكتب ويندوز مباشرة.
                </p>
                <p>
                  <strong>أو ملف EXE مستقل من GitHub:</strong>
                  <br />
                  من تبويب <strong>Actions</strong> في مستودعك اختر{' '}
                  <strong>Build Windows EXE</strong> ثم <strong>Run workflow</strong> لتنزيل ملف{' '}
                  <code className="rounded bg-black/40 px-1.5 py-0.5 text-amber-300">Sweet Crush.exe</code>.
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 py-2.5 text-sm font-bold text-[#1a0d12] cursor-pointer"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg border border-amber-400/30 bg-[#231528]/95 px-3 py-1.5 text-xs font-medium text-amber-200 shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      <span>وضع عدم الاتصال — اللعب محفوظ محلياً</span>
    </div>
  );
};
