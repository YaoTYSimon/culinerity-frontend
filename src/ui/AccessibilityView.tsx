import { reportAccessibilityHref, REPORT_PROBLEM_CONTACT } from '../content/reportProblem';
import { Disclosure } from './Disclosure';
import { PageHeader } from './PageHeader';
import { PillButton } from './PillButton';

const TESTED = [
  'Keyboard only: tab order, a visible focus ring, Escape closing the Menu and the language list, focus returning to the button.',
  'Screen widths of 390 px and 1280 px, and page zoom of 200% and 400% with no sideways scrolling.',
  'Text and control colours on all nine colour themes, by calculation (WCAG contrast ratios) and in the browser.',
  'Reduced motion: no animation plays when the device asks for less.',
  'Names for buttons, the Nearby map, the food access map and the price lines, read from the browser accessibility tree.',
  'English, Arabic (right to left) and Vietnamese, on every Menu page.',
  'Touch targets of at least 44 px.',
];

const NOT_TESTED = [
  'We have not tested with people who use assistive technology, and we have not used a screen reader such as VoiceOver, NVDA or TalkBack on every page.',
  'The translations are drafts. No fluent speaker has checked them yet, and layout was only checked in Arabic and Vietnamese.',
  'Printing, high-contrast and forced-colour modes, and browsers other than Chrome.',
  'Other devices: we tested one desktop browser at phone and desktop widths, not real phones.',
];

/** English only for now (the translations are unreviewed drafts); `lang="en"` keeps screen readers pronouncing it right in any interface language. A short, honest statement of what was tested and what was not. It never claims conformance with a standard. */
export function AccessibilityView({ onBack }: { onBack: () => void }) {
  const report = reportAccessibilityHref(REPORT_PROBLEM_CONTACT);
  return (
    <div lang="en" dir="ltr" className="grid gap-4">
      <PageHeader photo="policy-shared-meal" size={80}>
        <h1 tabIndex={-1} className="font-display text-[30px] text-balance outline-none max-[359px]:text-[26px]">Accessibility.</h1>
      </PageHeader>
      <p className="text-base text-pretty">
        We want Culinerity to work for everyone, and we check it as we build it. We have not had it tested by people who use assistive technology, so there will be gaps. We do not claim it meets any standard. We tested it against WCAG 2.2 AA and tell you below what that covered.
      </p>
      <Disclosure summary="What we tested">
        <ul aria-label="What we tested" className="grid list-disc gap-2 pl-5 pt-1 text-sm text-pretty">
          {TESTED.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </Disclosure>
      <Disclosure summary="What we have not tested">
        <ul aria-label="What we have not tested" className="grid list-disc gap-2 pl-5 pt-1 text-sm text-pretty">
          {NOT_TESTED.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </Disclosure>
      <Disclosure summary="Report a problem">
        <div className="grid justify-items-start gap-2 pt-1 text-sm text-pretty">
          {report ? (
            <>
              <p>Tell us which page, and what got in the way. Your email app opens with a message ready to send. Nothing about you is added.</p>
              <a href={report} className="focus-ring motion-colors inline-flex min-h-11 items-center text-sm font-semibold text-ink underline underline-offset-4">Report an accessibility problem</a>
            </>
          ) : (
            <p>A way to report an accessibility problem is not set up yet. It will appear here when it is.</p>
          )}
        </div>
      </Disclosure>
      <PillButton variant="text" onClick={onBack} className="-ms-3 justify-self-start">Back to Data and policy</PillButton>
    </div>
  );
}
