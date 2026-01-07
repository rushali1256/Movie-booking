import React, { useState, useEffect, useMemo } from 'react';
import { styles2, fontStyles } from '../assets/dummyStyles';
import axios from 'axios';
import { X, Film, Clock, Ticket } from 'lucide-react';

const formatSlot = (date) => {
    if (!(date instanceof Date)) date = new Date(date);
    return new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    }).format(date);
};

const fmtINR = (n) =>
    typeof n === "number"
        ? `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
        : "₹0";


function getStoredToken() {
    return (
        localStorage.getItem("token") ||
        localStorage.getItem("authToken") ||
        localStorage.getItem("accessToken") ||
        null
    );
}

const API_BASE = 'http://localhost:5000';

const Bookings = () => {
    const [selectedMovie, setSelectedMovie] = useState("");
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        async function fetchBookings() {
            setLoading(true);
            try {
                const token = getStoredToken();
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const params = { paymentStatus: "paid", limit: 1000 };

                let res;
                try {
                    res = await axios.get(`${API_BASE}/api/bookings/my`, { headers, params });
                } catch {
                    res = await axios.get(`${API_BASE}/api/bookings`, { headers, params });
                }

                const data = res?.data;
                const items =
                    Array.isArray(data) ? data :
                        Array.isArray(data?.items) ? data.items :
                            Array.isArray(data?.bookings) ? data.bookings : [];

                const mapped = items.map((b) => {
                    const movie =
                        (typeof b.movie === "object" && (b.movie.movieName || b.movie.title)) ||
                        b.movieName ||
                        (typeof b.movie === "string" && b.movie.length < 30 ? b.movie : "");

                    return {
                        id: b._id || b.id,
                        movie,
                        slot: b.showtime || b.slot || b.time || b.date,
                        paymentStatus: String(b.paymentStatus || "").toLowerCase(),
                        status: String(b.status || "").toLowerCase(),
                        amount: b.amount,
                        auditorium: b.auditorium,
                        customer: b.customer,
                        seats: b.seats
                    };
                });

                const paidOnly = mapped.filter(
                    (m) => m.paymentStatus === "paid" || m.status === "paid"
                );

                if (!cancelled) setBookings(paidOnly);
            } catch {
                if (!cancelled) setBookings([]);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchBookings();
        return () => { cancelled = true; };
    }, []);

    const movies = useMemo(() => {
        const set = new Set(
            bookings
                .map((b) => b.movie)
                .filter((m) => typeof m === "string" && m.trim() !== "")
        );
        return Array.from(set);
    }, [bookings]);

    const bookingsToShow = useMemo(() => {
        if (!selectedMovie) return bookings;
        return bookings.filter((b) => b.movie === selectedMovie);
    }, [bookings, selectedMovie]);

    const clearFilter = () => setSelectedMovie("");

    return (
        <div className={styles2.pageContainer} style={fontStyles.cinzelFont}>
            <div className={styles2.maxWidthContainer}>
                <header className={styles2.headerContainer}>
                    <form onSubmit={(e) => e.preventDefault()} className={styles2.formContainer}>
                        <label className="sr-only" htmlFor="movie">Movie</label>

                        <select
                            id="movie"
                            value={selectedMovie}
                            onChange={(e) => setSelectedMovie(e.target.value)}
                            className={styles2.select}
                        >
                            <option value="">All movies</option>
                            {movies.map((m) => (
                                <option value={m} key={m}>{m}</option>
                            ))}
                        </select>

                        <button
                            type="button"
                            onClick={clearFilter}
                            title="Clear movie"
                            className={styles2.clearButton}
                        >
                            <X className="w-4 h-4 inline-block" />
                        </button>
                    </form>
                </header>

                <section className={styles2.gridContainer}>
                    {loading && (
                        <div className={styles2.messageContainer}>
                            Loading bookings…
                        </div>
                    )}

                    {!loading && bookingsToShow.length === 0 && (
                        <div className={styles2.messageContainer}>
                            No paid bookings.
                        </div>
                    )}

                    {bookingsToShow.map((b) => {
                        const audiDisplay =
                            b.auditorium && b.auditorium.trim()
                                ? b.auditorium
                                : "Audi 1";

                        const amount = Number(b.amount) || 0;

                        return (
                            <article key={b.id} className={styles2.bookingCard}>
                                <div>
                                    <div className="flex items-start justify-between gap-1.5">
                                        <div className={styles2.movieIconContainer}>
                                            <Film className="w-5 h-5" />
                                        </div>
                                    </div>

                                    <div className={styles2.movieTitle}>{b.movie}</div>

                                    <div className={styles2.bookingId}>
                                        Booking ID:{' '}
                                        <span className={styles2.bookingIdValue}>{b.id}</span>
                                    </div>

                                    <div className={styles2.bookedByLabel}>Booked By</div>
                                    <div className={styles2.bookedByValue}>
                                        {b.customer || "-"}
                                    </div>
                                </div>

                                <div className="text-right">
                                    <div className={styles2.seatsLabel}>Seats</div>
                                    <div className={styles2.seatsValue}>
                                        {Array.isArray(b.seats) ? b.seats.length : 0}
                                    </div>
                                </div>

                                <div className={styles2.detailContainer}>
                                    <Clock className={styles2.detailIcon} />
                                    {b.slot ? formatSlot(b.slot) : "Time unavailable"}
                                </div>

                                <div className={styles2.detailItem}>
                                    <Ticket className={styles2.detailIcon} />
                                    <div className="text-sm text-gray-300">
                                        <span className={styles2.auditoriumLabel}>
                                            Auditorium:
                                        </span>
                                        <span className={styles2.auditoriumValue}>
                                            {audiDisplay}
                                        </span>
                                    </div>
                                </div>

                                <div className={styles2.detailItem}>
                                    <Ticket className={styles2.detailIcon} />
                                    <div>
                                        {Array.isArray(b.seats)
                                            ? b.seats
                                                .map(s =>
                                                    s.seat ||
                                                    s.label ||
                                                    s.seatId ||
                                                    (s.row && s.number ? `${s.row}${s.number}` : "")
                                                )
                                                .filter(Boolean)
                                                .join(", ")
                                            : "-"
                                        }
                                    </div>
                                </div>

                                <div className=" mt-4 flex items-center justify-between">
                                    <div>
                                        <div className={styles2.amountLabel}>Amount</div>
                                        <div className={styles2.amountValue}>{fmtINR(amount)}</div>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </section>
            </div>
        </div>
    );
};

export default Bookings;
