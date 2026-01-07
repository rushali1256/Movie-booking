import mongoose from "mongoose";
import Movie from "../models/movieModel.js";
import path from 'path';
import fs from 'fs';

const API_BASE = "http://localhost:5000";
//const BASE_URL = process.env.API_BASE;
//console.log("BASE_URL", BASE_URL);

/* ---------------------- small helpers ---------------------- */
const getUploadUrl = (val) => {
    if (!val) return null;
    if (typeof val === "string" && /^(https?:\/\/)/.test(val)) return val;
    const cleaned = String(val).replace(/^uploads\//, "");
    if (!cleaned) return null;
    return `${API_BASE}/uploads/${cleaned}`;
};

const extractFilenameFromUrl = (u) => {
    if (!u || typeof u !== "string") return null;
    const parts = u.split("/uploads/");
    if (parts[1]) return parts[1];
    if (u.startsWith("uploads/")) return u.replace(/^uploads\//, "");
    return /^[^\/]+\.[a-zA-Z0-9]+$/.test(u) ? u : null;
};

const tryUnlinkUploadUrl = (urlOrFilename) => {
    const fn = extractFilenameFromUrl(urlOrFilename);
    if (!fn) return;
    const filepath = path.join(process.cwd(), "uploads", fn);
    fs.unlink(filepath, (err) => {
        if (err) console.warn("Failed to unlink file", filepath, err?.message || err);
    });
};

const safeParseJSON = (v) => {
    if (!v) return null;
    if (typeof v === "object") return v;
    try { return JSON.parse(v); } catch { return null; }
};

const normalizeLatestPersonFilename = (value) => {
    if (!value) return null;
    if (typeof value === "string") {
        const fn = extractFilenameFromUrl(value);
        return fn || value;
    }
    if (typeof value === "object") {
        const candidate = value.filename || value.path || value.url || value.file || value.image || value.preview || null;
        return candidate ? normalizeLatestPersonFilename(candidate) : null;
    }
    return null;
};

const personToPreview = (p) => {
    if (!p) return { name: "", role: "", preview: null };
    const candidate = p.preview || p.file || p.image || p.url || null;
    return { name: p.name || "", role: p.role || "", preview: candidate ? getUploadUrl(candidate) : null };
};

/* ---------------------- shared transformers ---------------------- */
const buildLatestTrailerPeople = (arr = []) =>
    (arr || []).map((p) => ({
        name: (p && p.name) || "",
        role: (p && p.role) || "",
        file: normalizeLatestPersonFilename(p && (p.file || p.preview || p.url || p.image))
    }));

const enrichLatestTrailerForOutput = (lt = {}) => {
    const copy = { ...lt };
    copy.thumbnail = copy.thumbnail ? getUploadUrl(copy.thumbnail) : copy.thumbnail || null;

    const mapPerson = (p) => {
        const c = { ...(p || {}) };
        c.preview = c.file ? getUploadUrl(c.file) : (c.preview ? getUploadUrl(c.preview) : null);
        c.name = c.name || "";
        c.role = c.role || "";
        return c;
    };

    copy.directors = (copy.directors || []).map(mapPerson);
    copy.producers = (copy.producers || []).map(mapPerson);
    copy.singers = (copy.singers || []).map(mapPerson);
    return copy;
};

const normalizeItemForOutput = (it = {}) => {
    const obj = { ...it };

    obj.thumbnail = it.latestTrailer?.thumbnail
        ? getUploadUrl(it.latestTrailer.thumbnail)
        : (it.poster ? getUploadUrl(it.poster) : null);

    obj.trailerUrl = it.trailerUrl || (it.latestTrailer?.url || it.latestTrailer?.videoId) || null;

    if (it.type === "latestTrailers" && it.latestTrailer) {
        const lt = it.latestTrailer;
        obj.genres = obj.genres || lt.genres || [];
        obj.year = obj.year || lt.year || null;
        obj.rating = obj.rating || lt.rating || null;
        obj.duration = obj.duration || lt.duration || null;
        obj.description = obj.description || lt.description || lt.excerpt || "";
    }

    obj.cast = (it.cast || []).map(personToPreview);
    obj.directors = (it.directors || []).map(personToPreview);
    obj.producers = (it.producers || []).map(personToPreview);

    if (it.latestTrailer) obj.latestTrailer = enrichLatestTrailerForOutput(it.latestTrailer);

    obj.auditorium = it.auditorium || null;
    return obj;
};

// CREATE A MOVIE
export async function createMovie(req, res) {
    try {
        const body = req.body || {};

        const movieName = (body.movieName || body.title || "").trim();

        if (!movieName) {
            return res.status(400).json({
                success: false,
                message: "Movie name is required."
            });
        }

        const existingMovie = await Movie.findOne({
            movieName: { $regex: `^${movieName}$`, $options: "i" }
        });

        if (existingMovie) {
            return res.status(409).json({
                success: false,
                message: "Movie already exists."
            });
        }


        const posterUrl = req.files?.poster?.[0]?.filename ? getUploadUrl(req.files.poster[0].filename) : (body.poster || null);
        const trailerUrl = req.files?.trailerUrl?.[0]?.filename ? getUploadUrl(req.files.trailerUrl[0].filename) : (body.trailerUrl || null);
        const videoUrl = req.files?.videoUrl?.[0]?.filename ? getUploadUrl(req.files.videoUrl[0].filename) : (body.videoUrl || null);

        const categories = safeParseJSON(body.categories) || [];
        const slots = safeParseJSON(body.slots) || [];
        const seatPrices = safeParseJSON(body.seatPrices) || { standard: Number(body.standard || 0), recliner: Number(body.recliner || 0) };

        const cast = safeParseJSON(body.cast) || [];
        const directors = safeParseJSON(body.directors) || [];
        const producers = safeParseJSON(body.producers) || [];

        const attachFiles = (filesArrName, targetArr) => {
            if (!req.files?.[filesArrName]) return;
            req.files[filesArrName].forEach((file, idx) => {
                if (targetArr[idx]) targetArr[idx].file = file.filename;
                else targetArr[idx] = { name: "", file: file.filename };
            });
        };

        attachFiles("castFiles", cast);
        attachFiles("directorFiles", directors);
        attachFiles("producerFiles", producers);

        const latestTrailerBody = safeParseJSON(body.latestTrailer) || {};

        if (req.files?.ltThumbnail?.[0]?.filename) latestTrailerBody.thumbnail = req.files.ltThumbnail[0].filename;
        if (body.ltVideoUrl) latestTrailerBody.videoId = body.ltVideoUrl;
        if (body.ltUrl) latestTrailerBody.url = body.ltUrl;
        if (body.ltTitle) latestTrailerBody.title = body.ltTitle;

        latestTrailerBody.directors = buildLatestTrailerPeople(latestTrailerBody.directors || []);
        latestTrailerBody.producers = buildLatestTrailerPeople(latestTrailerBody.producers || []);
        latestTrailerBody.singers = buildLatestTrailerPeople(latestTrailerBody.singers || []);

        const doc = new Movie({
            _id: new mongoose.Types.ObjectId(),
            type: body.type || "normal",
            movieName: body.movieName || body.title || "",
            categories,
            poster: posterUrl,
            trailerUrl,
            videoUrl,
            rating: Number(body.rating) || 0,
            duration: Number(body.duration) || 0,
            slots,
            seatPrices,
            cast,
            directors,
            producers,
            story: body.story || "",
            latestTrailer: latestTrailerBody,
            auditorium: body.auditorium || "Audi 1"
        });

        const saved = await doc.save();
        return res.status(201).json({ success: true, message: 'Movie created.', data: saved });
    }
    catch (err) {
        console.error('CreateMovie Error:', err);
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
}

// GET MOVIES
export async function getMovies(req, res) {
    try {
        const items = await Movie.find().lean();
        const normalized = items.map(normalizeItemForOutput);
        return res.json({ success: true, items: normalized });
    }
    catch (err) {
        console.error('Getmovies Error:', err);
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
}

// GET MOVIE BY ID
export async function getMovieById(req, res) {
    try {
        const item = await Movie.findById(req.params.id).lean();
        if (!item) return res.status(404).json({ success: false, message: 'Movie not found' });
        return res.json({ success: true, item: normalizeItemForOutput(item) });
    }
    catch (err) {
        console.error('GetmoviesById Error:', err);
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
}

// DELETE MOVIE
export async function deleteMovie(req, res) {
    try {
        const m = await Movie.findById(req.params.id);
        if (!m) return res.status(404).json({ success: false, message: 'Movie not found' });

        if (m.poster) tryUnlinkUploadUrl(m.poster);
        if (m.latestTrailer?.thumbnail) tryUnlinkUploadUrl(m.latestTrailer.thumbnail);

        await Movie.findByIdAndDelete(req.params.id);
        return res.json({ success: true, message: 'Movie Deleted.' });
    }
    catch (err) {
        console.error('DeleteMovie Error:', err);
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
}
