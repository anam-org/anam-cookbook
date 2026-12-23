import { signIn } from "@/app/actions";
import { Assistant } from "@/components/Assistant";
import { listBookings, users } from "@/lib/bookings";
import { currentUser } from "@/lib/session";

export default async function Home() {
  const user = await currentUser();

  return (
    <main className="mx-auto max-w-2xl space-y-8 px-4 py-10">
      <h1 className="text-2xl font-semibold">Harbour Yoga</h1>

      <form action={signIn} className="flex gap-2">
        {Object.entries(users).map(([id, name]) => (
          <button
            key={id}
            name="user"
            value={id}
            aria-pressed={user?.id === id}
            className="rounded-lg border border-stone-300 px-4 py-2 aria-pressed:bg-stone-900 aria-pressed:text-white"
          >
            {user?.id === id ? `Signed in as ${name}` : `Sign in as ${name}`}
          </button>
        ))}
      </form>

      {user && (
        <>
          <section>
            <h2 className="font-medium">Your bookings</h2>
            <ul className="mt-2 space-y-1">
              {listBookings(user.id).map((booking) => (
                <li key={booking.bookingId}>
                  {booking.className}, {booking.when}
                </li>
              ))}
            </ul>
          </section>
          {/* The key ends the call when someone else signs in. */}
          <Assistant key={user.id} />
        </>
      )}
    </main>
  );
}
