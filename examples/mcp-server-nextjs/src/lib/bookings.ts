// A made-up yoga studio. Bookings live in memory, so they reset when the
// server restarts. Yours would come from your database.

export const users: Record<string, string> = { ada: "Ada", sam: "Sam" };

type Slot = { id: string; className: string; when: string };
type Booking = { id: string; userId: string; slotId: string };

const slots: Slot[] = [
  { id: "flow-tue", className: "Morning Flow", when: "Tuesday at 7am" },
  { id: "flow-thu", className: "Morning Flow", when: "Thursday at 7am" },
  { id: "flow-sat", className: "Morning Flow", when: "Saturday at 9am" },
  { id: "yin-mon", className: "Evening Yin", when: "Monday at 7pm" },
  { id: "yin-wed", className: "Evening Yin", when: "Wednesday at 7pm" },
];

// Kept on globalThis so every route, and Next.js dev reloads, share the bookings.
const shared = globalThis as typeof globalThis & { bookings?: Booking[] };
const bookings = (shared.bookings ??= [
  { id: "b1", userId: "ada", slotId: "flow-tue" },
  { id: "b2", userId: "ada", slotId: "yin-mon" },
  { id: "b3", userId: "sam", slotId: "flow-sat" },
]);

const findSlot = (id: string) => slots.find((slot) => slot.id === id)!;

export function listBookings(userId: string) {
  return bookings
    .filter((booking) => booking.userId === userId)
    .map((booking) => {
      const { className, when } = findSlot(booking.slotId);
      return {
        bookingId: booking.id,
        className,
        when,
        canMoveTo: slots
          .filter((slot) => slot.className === className && slot.id !== booking.slotId)
          .map((slot) => ({ slotId: slot.id, when: slot.when })),
      };
    });
}

/** Moves one of this user's bookings. Throws a message the persona can read out. */
export function moveBooking(userId: string, bookingId: string, slotId: string) {
  const booking = bookings.find((item) => item.id === bookingId && item.userId === userId);
  if (!booking) throw new Error("This person has no booking with that ID.");

  const slot = slots.find((item) => item.id === slotId);
  if (!slot || slot.className !== findSlot(booking.slotId).className) {
    throw new Error("That class doesn't run at that time.");
  }
  booking.slotId = slot.id;
  return { bookingId, className: slot.className, when: slot.when };
}
