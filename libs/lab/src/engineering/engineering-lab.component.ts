import { Component, signal, ChangeDetectionStrategy, inject, afterNextRender } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Icon } from '@resortos/ui';
import { LabInstrumentsService } from './lab-instruments.service';
@Component({
  standalone: true,
  providers: [LabInstrumentsService],
  imports: [Icon, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './engineering-lab.component.html',
})
export class EngineeringLabComponent {
  active = signal(0);
  sourceUrl() {
    const files = [
      'tsconfig.base.json',
      'apps/resortos/src/server.ts',
      'libs/admin/src/operations/admin-console.component.ts',
      'docs/workflow.md',
      'docs/defects.md',
      'AGENTS.md',
      'libs/data-access/src/property-seo.service.ts',
      'libs/lab/src/engineering/engineering-lab.component.ts',
    ];
    return 'https://github.com/Suraj1812/ResortOS/blob/main/' + files[this.active()];
  }
  private readonly instruments = inject(LabInstrumentsService);
  readonly busy = this.instruments.busy;
  inspectPath = '/';
  readonly inspector = this.instruments.inspector;
  readonly bench = this.instruments.bench;
  readonly schema = this.instruments.schema;
  engines = ['ChatGPT', 'Google AI Overviews', 'Perplexity'];
  engine = 'ChatGPT';
  query = '';
  citation = '';
  notes = '';
  observations = signal<
    { engine: string; query: string; url: string; notes: string; time: string }[]
  >([]);
  guardrails = [
    'Strict TypeScript and typed API contracts',
    'Nx module boundary enforcement',
    'Server validation and parameterized SQL',
    'HttpOnly sessions and private caching',
    'Keyboard controls and reduced-motion support',
    'Playwright flows and hydration error detection',
    'GitHub Actions: lint, unit, build, browser checks',
  ];
  topics = [
    {
      title: 'Angular architecture',
      label: 'FOUNDATIONS',
      description: 'Small boundaries. Clear responsibilities. Room to grow.',
    },
    {
      title: 'SSR & hydration',
      label: 'RENDERING',
      description: 'Useful before JavaScript. Interactive after hydration.',
    },
    {
      title: 'Grid performance',
      label: 'MEASURE, THEN OPTIMIZE',
      description: 'A large dataset should never feel like one.',
    },
    {
      title: 'AI development workflow',
      label: 'PROCESS EVIDENCE',
      description: 'Real work, recorded as it happens.',
    },
    {
      title: 'An AI coding mistake',
      label: 'DEFECT EVIDENCE',
      description: 'A mistake is useful when the fix is verifiable.',
    },
    {
      title: 'AI guardrails',
      label: 'AUTOMATED CONSTRAINTS',
      description: 'Make the intended architecture the easy path.',
    },
    {
      title: 'SEO & answer engines',
      label: 'DISCOVERABILITY',
      description: 'Useful content, expressed clearly for people and machines.',
    },
    {
      title: 'AI visibility',
      label: 'EVIDENCE, NOT ESTIMATES',
      description: 'Track citations without inventing a visibility score.',
    },
  ];
  constructor() {
    afterNextRender(() => {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem('resortos-observations') || '[]');
        if (Array.isArray(saved))
          this.observations.set(
            saved.filter(
              (
                entry,
              ): entry is {
                engine: string;
                query: string;
                url: string;
                notes: string;
                time: string;
              } =>
                typeof entry === 'object' &&
                entry !== null &&
                ['engine', 'query', 'url', 'notes', 'time'].every(
                  (key) => typeof (entry as Record<string, unknown>)[key] === 'string',
                ) &&
                String((entry as Record<string, unknown>)['url']).startsWith('https://'),
            ),
          );
      } catch {
        this.observations.set([]);
      }
    });
  }
  inspect() {
    return this.instruments.inspect(this.inspectPath);
  }
  benchmark() {
    return this.instruments.benchmark();
  }
  validateSchema() {
    return this.instruments.validateSchema();
  }
  saveObservation() {
    try {
      const url = new URL(this.citation);
      if (url.protocol !== 'https:') throw new Error('Use an HTTPS citation URL.');
      const o = {
        engine: this.engine,
        query: this.query,
        url: url.href,
        notes: this.notes,
        time: new Date().toISOString(),
      };
      this.observations.update((v) => [o, ...v]);
      localStorage.setItem('resortos-observations', JSON.stringify(this.observations()));
      this.query = '';
      this.citation = '';
      this.notes = '';
    } catch {
      this.notes = 'Use a valid HTTPS citation URL. ' + this.notes;
    }
  }
}
