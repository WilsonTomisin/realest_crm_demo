import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

/**
 * The framework asks for Igbo, Yoruba and Hausa alongside English. This is the
 * mechanism plus a first pass at the shell vocabulary — navigation, page titles
 * and the handful of labels that frame every screen. The non-English strings
 * are indicative and want a native speaker's review before anyone ships them;
 * the point here is that the surface is translatable at all, and that adding a
 * language is one object literal rather than a refactor.
 */
export type Language = 'en' | 'ig' | 'yo' | 'ha';

export const LANGUAGES: { value: Language; label: string; english: string }[] = [
  { value: 'en', label: 'English', english: 'English' },
  { value: 'ig', label: 'Igbo', english: 'Igbo' },
  { value: 'yo', label: 'Yorùbá', english: 'Yoruba' },
  { value: 'ha', label: 'Hausa', english: 'Hausa' },
];

const KEY = 'realest-crm:lang';

type Dict = Record<string, string>;

const en: Dict = {
  'nav.workspace': 'Workspace',
  'nav.finance': 'Finance',
  'nav.governance': 'Governance',
  'nav.account': 'Account',
  'nav.dashboard': 'Dashboard',
  'nav.leads': 'Leads',
  'nav.clients': 'Clients',
  'nav.estates': 'Estates',
  'nav.tasks': 'Tasks',
  'nav.accounts': 'Accounts',
  'nav.allocations': 'Allocations',
  'nav.realtors': 'Realtors',
  'nav.legal': 'Legal',
  'nav.approvals': 'Approvals & audit',
  'nav.settings': 'Settings',
  'term.payment': 'Payment',
  'term.outstanding': 'Outstanding',
  'term.plot': 'Plot',
  'term.estate': 'Estate',
  'term.client': 'Client',
  'term.search': 'Search',
};

const ig: Dict = {
  'nav.workspace': 'Ebe ọrụ',
  'nav.finance': 'Ego',
  'nav.governance': 'Ọchịchị',
  'nav.account': 'Akaụntụ',
  'nav.dashboard': 'Ebe nchịkọta',
  'nav.leads': 'Ndị nwere mmasị',
  'nav.clients': 'Ndị ahịa',
  'nav.estates': 'Ala',
  'nav.tasks': 'Ọrụ',
  'nav.accounts': 'Akaụntụ ego',
  'nav.allocations': 'Nkesa ala',
  'nav.realtors': 'Ndị na-ere ala',
  'nav.legal': 'Iwu',
  'nav.approvals': 'Nkwenye na ndekọ',
  'nav.settings': 'Ntọala',
  'term.payment': 'Ụgwọ',
  'term.outstanding': 'Ụgwọ fọdụrụ',
  'term.plot': 'Ala',
  'term.estate': 'Ogbe ala',
  'term.client': 'Onye ahịa',
  'term.search': 'Chọọ',
};

const yo: Dict = {
  'nav.workspace': 'Ibi iṣẹ́',
  'nav.finance': 'Ìnáwó',
  'nav.governance': 'Ìṣàkóso',
  'nav.account': 'Àkàǹtì',
  'nav.dashboard': 'Pátákó ìsàkóso',
  'nav.leads': 'Àwọn tó nífẹ̀ẹ́',
  'nav.clients': 'Àwọn oníbàárà',
  'nav.estates': 'Àwọn ilẹ̀',
  'nav.tasks': 'Iṣẹ́',
  'nav.accounts': 'Ìṣirò owó',
  'nav.allocations': 'Ìpín ilẹ̀',
  'nav.realtors': 'Àwọn atajà ilẹ̀',
  'nav.legal': 'Òfin',
  'nav.approvals': 'Ìfọwọ́sí àti àkọsílẹ̀',
  'nav.settings': 'Ètò',
  'term.payment': 'Ìsanwó',
  'term.outstanding': 'Owó tó ṣẹ́kù',
  'term.plot': 'Ilẹ̀',
  'term.estate': 'Ilẹ̀ ìtẹ̀dó',
  'term.client': 'Oníbàárà',
  'term.search': 'Wá',
};

const ha: Dict = {
  'nav.workspace': 'Wurin aiki',
  'nav.finance': 'Kuɗi',
  'nav.governance': 'Mulki',
  'nav.account': 'Asusu',
  'nav.dashboard': 'Allon bayanai',
  'nav.leads': 'Masu sha’awa',
  'nav.clients': 'Abokan ciniki',
  'nav.estates': 'Filaye',
  'nav.tasks': 'Ayyuka',
  'nav.accounts': 'Asusun kuɗi',
  'nav.allocations': 'Rabon filaye',
  'nav.realtors': 'Wakilan sayarwa',
  'nav.legal': 'Shari’a',
  'nav.approvals': 'Amincewa da tarihi',
  'nav.settings': 'Saituna',
  'term.payment': 'Biyan kuɗi',
  'term.outstanding': 'Sauran kuɗi',
  'term.plot': 'Fili',
  'term.estate': 'Unguwa',
  'term.client': 'Abokin ciniki',
  'term.search': 'Nema',
};

const DICTS: Record<Language, Dict> = { en, ig, yo, ha };

interface I18nValue {
  lang: Language;
  setLang: (l: Language) => void;
  /** Falls back to English, then to the key itself, so nothing renders blank. */
  t: (key: string) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const stored = localStorage.getItem(KEY);
      return stored === 'ig' || stored === 'yo' || stored === 'ha' ? stored : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, lang);
    } catch {
      // Non-fatal: the choice still applies for this session.
    }
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      setLang,
      t: (key: string) => DICTS[lang][key] ?? en[key] ?? key,
    }),
    [lang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
