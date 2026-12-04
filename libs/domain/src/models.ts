export interface Property {
  id: string;
  name: string;
  location: string;
  island: string;
  description: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  guests: number;
  image: string;
  lat: number;
  lng: number;
  amenities: string[];
}
export type ReservationStatus = 'Upcoming' | 'In stay' | 'Completed';
export interface Reservation {
  id: string;
  propertyId: string;
  property: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  total: number;
  status: ReservationStatus;
}
export interface BookedRange {
  start: string;
  end: string;
}
export interface BookingRequest extends BookedRange {
  propertyId: string;
  guests: number;
  name: string;
  email: string;
}
export interface BookingConfirmation {
  id: string;
  total: number;
  demo: true;
}
export interface OperationsBooking extends BookedRange {
  id: string;
  propertyId: string;
  guests: number;
  total: number;
}
