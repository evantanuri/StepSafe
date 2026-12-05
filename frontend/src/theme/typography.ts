// Font Atkinson Hyperlegible Next (Braille Institute), dirancang untuk keterbacaan
// tinggi, cocok untuk aplikasi aksesibilitas. Di Android, fontWeight tidak memilih
// berkas font kustom, jadi setiap ketebalan memakai fontFamily tersendiri.
import { AtkinsonHyperlegibleNext_400Regular } from '@expo-google-fonts/atkinson-hyperlegible-next/400Regular';
import { AtkinsonHyperlegibleNext_500Medium } from '@expo-google-fonts/atkinson-hyperlegible-next/500Medium';
import { AtkinsonHyperlegibleNext_600SemiBold } from '@expo-google-fonts/atkinson-hyperlegible-next/600SemiBold';
import { AtkinsonHyperlegibleNext_700Bold } from '@expo-google-fonts/atkinson-hyperlegible-next/700Bold';
import { AtkinsonHyperlegibleNext_800ExtraBold } from '@expo-google-fonts/atkinson-hyperlegible-next/800ExtraBold';

export const FONT = {
  regular: 'AtkinsonHyperlegibleNext_400Regular',
  medium: 'AtkinsonHyperlegibleNext_500Medium',
  semibold: 'AtkinsonHyperlegibleNext_600SemiBold',
  bold: 'AtkinsonHyperlegibleNext_700Bold',
  extrabold: 'AtkinsonHyperlegibleNext_800ExtraBold',
} as const;

/** Peta untuk useFonts di App.tsx. */
export const FONT_ASSETS = {
  [FONT.regular]: AtkinsonHyperlegibleNext_400Regular,
  [FONT.medium]: AtkinsonHyperlegibleNext_500Medium,
  [FONT.semibold]: AtkinsonHyperlegibleNext_600SemiBold,
  [FONT.bold]: AtkinsonHyperlegibleNext_700Bold,
  [FONT.extrabold]: AtkinsonHyperlegibleNext_800ExtraBold,
};
