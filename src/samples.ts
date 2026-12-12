import { newCard } from './library'
import type { Library } from './model'

export const samples = [
  {
    name: 'واژه‌های انگلیسی',
    pairs: [
      ['Figure out', 'فهمیدن، سر درآوردن از چیزی'],
      ['A piece of cake', 'کاری خیلی آسان'],
      ['Look forward to', 'مشتاق چیزی بودن'],
      ['Once in a blue moon', 'به‌ندرت'],
      ['Break the ice', 'یخ جمع را شکستن'],
    ],
  },
  {
    name: 'برنامه‌نویسی وب',
    pairs: [
      ['برای متصل کردن یک label به input از کدام ویژگی HTML استفاده می‌کنیم؟', 'for'],
      ['کدام متد آرایه را با تبدیل تک‌تک اعضا به یک آرایهٔ تازه تبدیل می‌کند؟', 'map'],
      ['کد وضعیت HTTP برای صفحهٔ پیدا نشده چیست؟', '404'],
      ['در CSS برای فاصلهٔ داخل کادر از چه خاصیتی استفاده می‌کنیم؟', 'padding'],
      ['تگ اصلی نوار ناوبری در HTML چیست؟', 'nav'],
      ['با کدام تابع یک رشتهٔ JSON را در جاوااسکریپت می‌خوانیم؟', 'JSON.parse'],
    ],
  },
  {
    name: 'جغرافیای ایران',
    pairs: [
      ['کوه دماوند در کدام استان قرار دارد؟', 'مازندران'],
      ['مرکز استان کهگیلویه و بویراحمد کجاست؟', 'یاسوج'],
      ['نام تنگهٔ بین خلیج فارس و دریای عمان چیست؟', 'هرمز'],
      ['قلعهٔ فلک‌الافلاک در کدام شهر است؟', 'خرم‌آباد'],
    ],
  },
]

export function sampleDeck(index: number): Library {
  const { name, pairs } = samples[index]
  const id = crypto.randomUUID()
  return { decks: [{ id, name }], cards: pairs.map(([q, a]) => newCard(id, q, a)) }
}
