"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Upload,
  UserPlus,
} from "lucide-react";
import { HOUSE_DEFINITIONS, SPORTS_LIST } from "@/lib/constants";
import type { PlayerCategory } from "@/types/auction";

export function RegisterClient() {
  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [semester, setSemester] = useState(2);
  const [classification, setClassification] = useState<"JUNIOR" | "SENIOR">("JUNIOR");
  const [originalHouseId, setOriginalHouseId] = useState<string>(HOUSE_DEFINITIONS[0].id);
  const [photoUrl, setPhotoUrl] = useState("");
  const [primarySport, setPrimarySport] = useState<string>(SPORTS_LIST[0]);
  const [secondarySport, setSecondarySport] = useState<string>("");
  const [playingPosition, setPlayingPosition] = useState("");
  const [yearsExperience, setYearsExperience] = useState("2");
  const [previousTournaments, setPreviousTournaments] = useState("");
  const [achievements, setAchievements] = useState("");
  const [certificates, setCertificates] = useState<Array<{ name: string; url: string }>>([]);
  const [preferredCategory, setPreferredCategory] = useState<PlayerCategory>("B");

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileUpload(file: File, kind: "photo" | "certificate") {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", kind);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data as { url: string; name: string };
  }

  async function onPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const uploaded = await handleFileUpload(file, "photo");
      setPhotoUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo upload failed");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function onCertChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadingCert(true);
    setError(null);
    try {
      const results: Array<{ name: string; url: string }> = [];
      for (const f of files) {
        results.push(await handleFileUpload(f, "certificate"));
      }
      setCertificates((prev) => [...prev, ...results]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Certificate upload failed");
    } finally {
      setUploadingCert(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          studentId,
          email,
          password,
          semester,
          classification,
          originalHouseId: classification === "SENIOR" ? originalHouseId : null,
          photoUrl,
          primarySport,
          secondarySport: secondarySport || null,
          playingPosition,
          yearsExperience: Number(yearsExperience),
          previousTournaments,
          achievements,
          certificates,
          preferredCategory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      window.location.assign("/student/dashboard");
    } catch {
      setError("Network error submitting registration.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="broadcast-card-gold rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="border-b border-white/10 pb-4">
        <div className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
          Athlete Onboarding
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-1">
          STAR PLAYER REGISTRATION FORM
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Status Pipeline: <strong className="text-sky-300">PENDING → UNDER REVIEW → APPROVED / REJECTED</strong>.
          Only admin-approved players enter the live auction pool.
        </p>
      </div>

      {/* Identity & Classification */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Siddharth Menon"
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Student ID *
          </label>
          <input
            type="text"
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder="e.g. NIAT26-108"
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white uppercase"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            College Email *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@student.niatcdu.edu"
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Portal Password * (min 6 chars)
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create password to track status"
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Semester *
          </label>
          <select
            value={semester}
            onChange={(e) => setSemester(Number(e.target.value))}
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Classification *
          </label>
          <select
            value={classification}
            onChange={(e) => setClassification(e.target.value as "JUNIOR" | "SENIOR")}
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          >
            <option value="JUNIOR">Junior (New / Incoming Batch)</option>
            <option value="SENIOR">Senior (Existing House Member)</option>
          </select>
        </div>

        {classification === "SENIOR" && (
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Original / Existing House (Required for Seniors) *
            </label>
            <select
              value={originalHouseId}
              onChange={(e) => setOriginalHouseId(e.target.value)}
              className="w-full rounded-xl border border-amber-400/35 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
            >
              {HOUSE_DEFINITIONS.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Sporting Profile */}
      <div className="border-t border-white/10 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Primary Sport *
          </label>
          <select
            value={primarySport}
            onChange={(e) => setPrimarySport(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          >
            {SPORTS_LIST.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Secondary Sport (Optional)
          </label>
          <select
            value={secondarySport}
            onChange={(e) => setSecondarySport(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          >
            <option value="">None</option>
            {SPORTS_LIST.filter((sp) => sp !== primarySport).map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Playing Position / Specialization *
          </label>
          <input
            type="text"
            required
            value={playingPosition}
            onChange={(e) => setPlayingPosition(e.target.value)}
            placeholder="e.g. Fast Bowler, Point Guard, Striker"
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Years of Experience *
          </label>
          <input
            type="number"
            min="0"
            max="15"
            step="0.5"
            required
            value={yearsExperience}
            onChange={(e) => setYearsExperience(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Player Category Preference *
          </label>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { cat: "A", label: "Category A (Marquee)" },
                { cat: "B", label: "Category B (Pro)" },
                { cat: "C", label: "Category C (Emerging)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.cat}
                type="button"
                onClick={() => setPreferredCategory(opt.cat)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  preferredCategory === opt.cat
                    ? "border-amber-400 bg-amber-500/20 text-amber-300"
                    : "border-white/10 bg-[#040917] text-slate-300 hover:bg-white/5"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Previous Tournaments *
          </label>
          <textarea
            rows={2}
            required
            value={previousTournaments}
            onChange={(e) => setPreviousTournaments(e.target.value)}
            placeholder="List key inter-college, district, or state tournaments..."
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Sports Achievements *
          </label>
          <textarea
            rows={2}
            required
            value={achievements}
            onChange={(e) => setAchievements(e.target.value)}
            placeholder="Medals, MVP awards, captaincy records, statistics..."
            className="w-full rounded-xl border border-white/15 bg-[#040917] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
      </div>

      {/* File Uploads */}
      <div className="border-t border-white/10 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-dashed border-sky-400/35 bg-[#040917] p-4 space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
            <Upload className="h-4 w-4" /> Profile Photograph (JPG/PNG/WEBP)
          </label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onPhotoChange}
            className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sky-300"
          />
          {uploadingPhoto && (
            <div className="text-xs text-sky-300 flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading photo...
            </div>
          )}
          {photoUrl && (
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> Profile photo uploaded
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-dashed border-amber-400/35 bg-[#040917] p-4 space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <FileText className="h-4 w-4" /> Certificates Upload (PDF/Images)
          </label>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={onCertChange}
            className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-amber-300"
          />
          {uploadingCert && (
            <div className="text-xs text-amber-300 flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading certificates...
            </div>
          )}
          {certificates.length > 0 && (
            <div className="text-xs text-emerald-400 space-y-1">
              {certificates.map((c, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {c.name}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || uploadingPhoto || uploadingCert}
        className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 py-3.5 text-sm font-extrabold uppercase tracking-wider text-slate-950 shadow-xl shadow-amber-500/20 hover:brightness-110 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
        Submit Star Player Registration
      </button>
    </form>
  );
}
