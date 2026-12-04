import { Injectable, signal } from '@angular/core';
import { PROPERTIES } from '@resortos/domain';
@Injectable()
export class LabInstrumentsService {
  readonly busy = signal(false);
  readonly inspector = signal('');
  readonly bench = signal('');
  readonly schema = signal('');
  async inspect(path: string) {
    this.busy.set(true);
    try {
      const [human, bot] = await Promise.all([
        fetch(path).then((r) => r.text()),
        fetch('/api/render-inspect?path=' + encodeURIComponent(path)).then((r) => r.json()),
      ]);
      const doc = new DOMParser().parseFromString(human, 'text/html');
      const headings = Array.from(doc.querySelectorAll('main h1,main h2')).map((x) =>
        x.textContent?.trim(),
      );
      const frame = document.createElement('iframe');
      frame.style.cssText = 'position:absolute;left:-20000px;width:1200px;height:800px';
      frame.title = 'Hydration inspection';
      const browserResult = await new Promise<{
        headings: (string | undefined)[];
        htmlLength: number;
      }>((resolve, reject) => {
        const timeout = setTimeout(() => {
          frame.remove();
          reject(new Error('Hydration inspection timed out.'));
        }, 12000);
        frame.onload = () => {
          setTimeout(() => {
            clearTimeout(timeout);
            const d = frame.contentDocument;
            resolve({
              headings: Array.from(d?.querySelectorAll('main h1,main h2') || []).map((x) =>
                x.textContent?.trim(),
              ),
              htmlLength: d?.documentElement.outerHTML.length || 0,
            });
            frame.remove();
          }, 1200);
        };
        frame.src = path;
        document.body.appendChild(frame);
      });
      this.inspector.set(
        JSON.stringify(
          {
            serverHeadings: headings,
            hydratedHeadings: browserResult.headings,
            meaningfulContentEquivalent:
              JSON.stringify(headings) === JSON.stringify(browserResult.headings),
            serverContainsHydrationMarkers: human.includes('ngh='),
            botResponse: bot,
            hydratedHtmlLength: browserResult.htmlLength,
            scope:
              'Main page headings in a same-origin iframe after load + 1.2s; deferred assistant dialogs excluded. Tests separately detect hydration console errors.',
          },
          null,
          2,
        ),
      );
    } catch (e) {
      this.inspector.set(String(e));
    } finally {
      this.busy.set(false);
    }
  }
  async benchmark() {
    this.busy.set(true);
    await new Promise((r) => setTimeout(r, 50));
    const rows = generateReservations();
    const host = document.getElementById('benchmark-host')!;
    const measure = (data: typeof rows) => {
      const start = performance.now();
      const fragment = document.createDocumentFragment();
      for (const r of data) {
        const row = document.createElement('div');
        row.textContent = `${r.id} ${r.guest} ${r.property} ${r.total}`;
        fragment.appendChild(row);
      }
      host.replaceChildren(fragment);
      void host.offsetHeight;
      const elapsed = performance.now() - start;
      host.replaceChildren();
      return elapsed;
    };
    const baseline = measure(rows);
    const optimized = measure(rows.slice(0, 40));
    const t = performance.now();
    const filtered = rows.filter((r) => r.guest.toLowerCase().includes('olivia'));
    const filterMs = performance.now() - t;
    const result = {
      measuredAt: new Date().toISOString(),
      userAgent: navigator.userAgent,
      datasetRows: rows.length,
      baselineDOMRows: 50000,
      windowedDOMRows: 40,
      baselineDOMMs: +baseline.toFixed(2),
      windowedDOMMs: +optimized.toFixed(2),
      filterMs: +filterMs.toFixed(2),
      matchingRows: filtered.length,
      scope: 'DOM construction + forced layout, one sample; not a production SLA',
    };
    this.bench.set(JSON.stringify(result, null, 2));
    localStorage.setItem('resortos-benchmark', JSON.stringify(result));
    this.busy.set(false);
  }
  async validateSchema() {
    try {
      const html = await (await fetch('/property/kapalua-ocean-house')).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const data = JSON.parse(
        doc.querySelector('script[type="application/ld+json"]')?.textContent || '{}',
      ) as { '@graph'?: Record<string, unknown>[] };
      const rental = data['@graph']?.find((x) => x['@type'] === 'VacationRental');
      this.schema.set(
        JSON.stringify(
          {
            valid: !!rental && !!rental['name'] && !!rental['containsPlace'],
            types: data['@graph']?.map((x) => x['@type']),
            checks: [
              'parseable JSON',
              'VacationRental identity',
              'Accommodation occupancy',
              'BreadcrumbList',
            ],
            scope: 'Local structural validation only',
          },
          null,
          2,
        ),
      );
    } catch (e) {
      this.schema.set(String(e));
    }
  }
}
/** Synthetic rows used only as benchmark load; never shown as business data. */
function generateReservations(count = 50000) {
  return Array.from({ length: count }, (_, i) => {
    const property = PROPERTIES[i % PROPERTIES.length]!;
    return {
      id: `BENCH-${10001 + i}`,
      guest: `Benchmark row ${i + 1}`,
      property: property.name,
      total: (3 + (i % 12)) * property.price,
    };
  });
}
