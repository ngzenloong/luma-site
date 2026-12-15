import { installCommand } from '../../app/site';
import copy from '../../content/landing.json';
import { CopyEmphasis } from '../../landing/CopyEmphasis';
import { BrandText } from '../Wordmark';
import './visual-studies.css';

export function TypographyStudy() {
  return (
    <div className="visual-study">
      <section className="type-opening" aria-label="Landing typography specimen">
        <div className="type-hero">
          <span className="type-wordmark">
            <BrandText />
          </span>
          <h2 className="opening-headline">
            <CopyEmphasis>{copy.hero.first + ' ' + copy.hero.second}</CopyEmphasis>
          </h2>
          <p className="opening-lead">{copy.hero.description}</p>
        </div>
        <p className="type-intent">
          Rationalist sets the wordmark and headlines. A light title establishes the subject, a
          heavier phrase carries the emphasis, and the lead describes the next step in a steady
          weight.
        </p>
      </section>

      <section className="study-section">
        <h2>Type families</h2>
        <dl className="type-families">
          <div>
            <dt>TT Rationalist</dt>
            <dd>
              <span className="type-family-display" aria-hidden="true">
                Aa.
              </span>
              <span>Headlines, chapter titles and wordmark</span>
            </dd>
          </div>
          <div>
            <dt>TT Norms Pro</dt>
            <dd>
              <span className="type-family-sans" aria-hidden="true">
                Aa.
              </span>
              <span>Reading copy, labels and controls</span>
            </dd>
          </div>
          <div>
            <dt>TT Norms Pro Mono</dt>
            <dd>
              <span className="type-family-mono" aria-hidden="true">
                Aa.
              </span>
              <span>Commands, paths and measurements</span>
            </dd>
          </div>
        </dl>
      </section>
      <section className="study-section">
        <h2>Type in context</h2>
        <dl className="type-roles">
          <div>
            <dt>
              Wordmark <small>Rationalist Regular · 400</small>
            </dt>
            <dd className="type-wordmark">
              <BrandText />
            </dd>
          </div>
          <div>
            <dt>
              Chapter <small>Rationalist Light / Medium · 300 / 500</small>
            </dt>
            <dd className="type-chapter">
              <CopyEmphasis>{copy.features.plan.heading}</CopyEmphasis>
            </dd>
          </div>
          <div>
            <dt>
              Lead <small>Norms Pro Regular · 400</small>
            </dt>
            <dd className="type-lead">{copy.features.plan.description}</dd>
          </div>
          <div>
            <dt>
              Control <small>Norms Pro Medium · 500</small>
            </dt>
            <dd className="type-control">Approve changes</dd>
          </div>
          <div>
            <dt>
              CLI <small>Norms Pro Mono Regular · 400</small>
            </dt>
            <dd className="type-cli">
              <code>{installCommand}</code>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
