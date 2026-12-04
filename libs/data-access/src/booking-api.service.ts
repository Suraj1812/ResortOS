import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { operationsReservation, type OperationsBooking, type Reservation } from '@resortos/domain';
import type { BookingRequest, BookingConfirmation, BookedRange } from '@resortos/domain';
@Injectable({ providedIn: 'root' })
export class BookingApiService {
  private readonly http = inject(HttpClient);
  availability(propertyId: string): Promise<BookedRange[]> {
    return firstValueFrom(this.http.get<BookedRange[]>('/api/availability/' + propertyId));
  }
  async operations(): Promise<Reservation[]> {
    const bookings = await firstValueFrom(
      this.http.get<OperationsBooking[]>('/api/private/bookings'),
    );
    return bookings.map((booking) => operationsReservation(booking));
  }
  async reserve(request: BookingRequest): Promise<BookingConfirmation> {
    try {
      return await firstValueFrom(this.http.post<BookingConfirmation>('/api/bookings', request));
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse) {
        const body = error.error as { error?: unknown };
        throw new Error(
          typeof body?.error === 'string' ? body.error : 'Unable to save reservation.',
        );
      }
      throw error;
    }
  }
}
