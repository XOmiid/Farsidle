import RapBracket from '@/components/music/RapBracket';

export const metadata = {
  title: 'موسیقی فارسی — انتخاب رپ سال',
  description:
    'از ۲۰۰۴ تا امروز، در هر سال یک قطعهٔ رپ فارسی انتخاب کن و سه آهنگ برترت را با دوستانت به اشتراک بگذار.',
  openGraph: {
    title: 'انتخاب رپ سال | فارسیدل',
    description: 'برندهٔ هر سال را انتخاب کن و سه آهنگ برتر رپ فارسی‌ات را بساز.',
  },
};

export default function Page() {
  return <RapBracket />;
}
