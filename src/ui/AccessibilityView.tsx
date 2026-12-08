import { reportAccessibilityHref, REPORT_PROBLEM_CONTACT } from '../content/reportProblem';
import { A11Y_TEXT } from '../content/uiText';
import { useI18n } from '../i18n/I18nProvider';
import { Disclosure } from './Disclosure';
import { PageHeader } from './PageHeader';
import { PillButton } from './PillButton';
import { WithEnglish, Words } from './Words';

const T = A11Y_TEXT;
const TESTED = [T.testedKeyboard, T.testedWidths, T.testedColours, T.testedMotion, T.testedNames, T.testedLanguages, T.testedTargets];
const NOT_TESTED = [T.notAssistive, T.notDrafts, T.notPrinting, T.notDevices];

/** A short, honest statement of what was tested and what was not. It never claims conformance with a standard. In another language it is a draft with the English one tap away. */
export function AccessibilityView({ onBack }: { onBack: () => void }) {
  const { t, language } = useI18n();
  const english = language.code !== 'en' && <p className="text-sm text-pretty text-muted">{t('a11y.englishNote')}</p>;
  const report = reportAccessibilityHref(REPORT_PROBLEM_CONTACT);
  return (
    <div className="grid gap-4">
      <PageHeader photo="policy-shared-meal" size={80}>
        <h1 tabIndex={-1} className="font-display text-[30px] text-balance outline-none max-[359px]:text-[26px]">{t('a11y.title')}</h1>
      </PageHeader>
      <WithEnglish untranslated={english}>
        <p className="text-base text-pretty"><Words of={T.intro} /></p>
        <Disclosure summary={t('a11y.tested')}>
          <ul aria-label={t('a11y.tested')} className="grid list-disc gap-2 ps-5 pt-1 text-sm text-pretty">
            {TESTED.map((x) => <li key={x}><Words of={x} /></li>)}
          </ul>
        </Disclosure>
        <Disclosure summary={t('a11y.notTested')}>
          <ul aria-label={t('a11y.notTested')} className="grid list-disc gap-2 ps-5 pt-1 text-sm text-pretty">
            {NOT_TESTED.map((x) => <li key={x}><Words of={x} /></li>)}
          </ul>
        </Disclosure>
        <Disclosure summary={t('a11y.report')}>
          <div className="grid justify-items-start gap-2 pt-1 text-sm text-pretty">
            {report ? (
              <>
                <p><Words of={T.reportHow} /></p>
                <a href={report} className="focus-ring motion-colors inline-flex min-h-11 items-center text-sm font-semibold text-ink underline underline-offset-4">{t('a11y.reportLink')}</a>
              </>
            ) : (
              <p><Words of={T.reportNone} /></p>
            )}
          </div>
        </Disclosure>
      </WithEnglish>
      <PillButton variant="text" onClick={onBack} className="-ms-3 justify-self-start">{t('a11y.back')}</PillButton>
    </div>
  );
}
