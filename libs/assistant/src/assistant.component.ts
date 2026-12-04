import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Icon } from '@resortos/ui';
import { ResortStore } from '@resortos/data-access';
import { formatAnswer, type AnswerBlock } from './format-answer';
interface AssistantStatus {
  available: boolean;
  note: string;
  budget: { spentUsd: number; reservedUsd: number; cutoffUsd: number; remainingUsd: number } | null;
}
interface AssistantAnswer {
  text: string;
  source: 'measured';
  cached: boolean;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}
/** One bubble in the conversation. Assistant turns carry their formatted blocks and usage. */
type ChatTurn =
  | { role: 'user'; text: string }
  | { role: 'assistant'; text: string; blocks: AnswerBlock[]; answer: AssistantAnswer };
/** Visitor messages allowed in one conversation; a page refresh starts a new one. */
export const MAX_USER_MESSAGES = 5;
@Component({
  selector: 'ro-assistant',
  imports: [FormsModule, Icon, CurrencyPipe],
  templateUrl: './assistant.component.html',
  styleUrl: './assistant.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssistantComponent {
  readonly store = inject(ResortStore);
  /** Open immediately when the visitor clicked the placeholder launcher. */
  readonly openOnLoad = input(false);
  private readonly http = inject(HttpClient);
  readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly injector = inject(Injector);
  readonly status = signal<AssistantStatus | null>(null);
  readonly error = signal('');
  readonly busy = signal(false);
  /** Every question and answer of this conversation, oldest first. */
  readonly turns = signal<ChatTurn[]>([]);
  readonly maxMessages = MAX_USER_MESSAGES;
  readonly sentCount = computed(() => this.turns().filter((t) => t.role === 'user').length);
  readonly limitReached = computed(() => this.sentCount() >= MAX_USER_MESSAGES);
  private readonly thread = viewChild<ElementRef<HTMLElement>>('thread');
  constructor() {
    afterNextRender(() => {
      if (this.openOnLoad()) void this.open();
    });
  }
  readonly suggestions = [
    'Oceanfront for six with a pool',
    'Somewhere quiet on Kauaʻi',
    'Best home for a family of ten',
  ];
  mode = 'concierge';
  prompt = '';
  async open() {
    this.dialog().nativeElement.showModal();
    await this.refreshStatus();
  }
  /** Close only on backdrop clicks; returns nothing so inner clicks keep their default action. */
  onBackdrop(event: MouseEvent) {
    if (event.target === this.dialog().nativeElement) this.close();
  }
  /** Enter sends; Shift+Enter keeps a new line. */
  onEnter(event: KeyboardEvent) {
    if (event.shiftKey || event.isComposing) return;
    event.preventDefault();
    void this.ask();
  }
  close() {
    this.dialog().nativeElement.close();
  }
  async refreshStatus() {
    try {
      this.status.set(await firstValueFrom(this.http.get<AssistantStatus>('/api/ai/status')));
    } catch {
      this.error.set('The assistant service is currently unavailable.');
    }
  }
  async ask() {
    const prompt = this.prompt.trim();
    if (prompt.length < 3 || this.busy() || this.limitReached()) return;
    // Earlier completed exchanges, so the assistant remembers the conversation.
    const history = this.turns().map((turn) => ({ role: turn.role, content: turn.text }));
    this.busy.set(true);
    this.error.set('');
    this.turns.update((turns) => [...turns, { role: 'user', text: prompt }]);
    this.prompt = '';
    this.scrollToLatestQuestion();
    try {
      const answer = await firstValueFrom(
        this.http.post<AssistantAnswer>('/api/ai/answer', { mode: this.mode, prompt, history }),
      );
      this.turns.update((turns) => [
        ...turns,
        { role: 'assistant', text: answer.text, blocks: formatAnswer(answer.text), answer },
      ]);
      // Start the reader at the newest question, with its answer right below it.
      this.scrollToLatestQuestion();
      await this.refreshStatus();
    } catch (error: unknown) {
      // An unanswered message does not count toward the limit; give it back to edit or resend.
      this.turns.update((turns) => turns.slice(0, -1));
      this.prompt = prompt;
      const body = error instanceof HttpErrorResponse ? (error.error as { error?: string }) : null;
      this.error.set(body?.error || 'The assistant could not answer. Please try again.');
    } finally {
      this.busy.set(false);
    }
  }

  private scrollToLatestQuestion() {
    afterNextRender(
      () => {
        const thread = this.thread()?.nativeElement;
        const questions = thread?.querySelectorAll<HTMLElement>('.assistant-question');
        const latest = questions?.[questions.length - 1];
        if (!thread || !latest) return;
        const offset =
          latest.getBoundingClientRect().top -
          thread.getBoundingClientRect().top +
          thread.scrollTop;
        thread.scrollTo({ top: Math.max(0, offset - 12) });
      },
      { injector: this.injector },
    );
  }
}
