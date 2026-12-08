import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Clock3 } from "lucide-react";
import api from "../../utils/apiClient";
import { useToast } from "../../components/common/ToastContext";

const formatRemaining = (seconds) => {
  if (seconds == null) return "-";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const UserTryoutDetailPage = () => {
  const { id } = useParams();
  const { show } = useToast();
  const [tryout, setTryout] = useState(null);
  const [soal, setSoal] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [remaining, setRemaining] = useState(null);
  const [autoSubmitted, setAutoSubmitted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const answeredCount = soal.reduce(
    (acc, item) => (answers[item.bank_soal_id] ? acc + 1 : acc),
    0,
  );
  const unansweredCount = Math.max(soal.length - answeredCount, 0);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/user/tryout/${id}`);
        setTryout(res.data);
        setSoal(res.data?.soal || []);
        if (res.data?.durasi) {
          setRemaining(res.data.durasi * 60);
        }
      } catch (e) {
        show(
          "error",
          e.response?.data?.message || "Gagal memuat detail tryout",
        );
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!tryout || remaining == null) return;
    if (remaining <= 0) return;
    const timer = setInterval(() => {
      setRemaining((prev) => (prev != null ? prev - 1 : prev));
    }, 1000);
    return () => clearInterval(timer);
  }, [tryout, remaining]);

  useEffect(() => {
    if (!tryout) return;
    if (remaining !== 0) return;
    if (autoSubmitted || submitting || result) return;
    setAutoSubmitted(true);
    handleSubmit(true);
  }, [remaining, tryout, autoSubmitted, submitting, result]);

  const handleAnswerChange = (bankSoalId, label) => {
    setAnswers((prev) => ({
      ...prev,
      [bankSoalId]: label,
    }));
  };

  const handleSubmit = async (auto = false) => {
    if (!Object.keys(answers).length) {
      if (!auto) {
        show("error", "Pilih jawaban terlebih dahulu.");
      }
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post(`/user/tryout/${id}/submit`, {
        answers,
      });
      setResult(res.data);
      if (!auto) {
        show("success", "Jawaban berhasil dikirim. Lihat hasil di bawah.");
      } else {
        show("success", "Waktu habis, jawaban otomatis dikirim.");
      }
    } catch (e) {
      show(
        "error",
        e.response?.data?.message || "Gagal mengirim jawaban tryout",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !tryout) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-500">Memuat detail tryout...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 leading-snug">
            {tryout.judul_tryout}
          </h1>
          {tryout.deskripsi && (
            <p className="text-sm md:text-base text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
              {tryout.deskripsi}
            </p>
          )}
          <p className="text-xs md:text-sm font-medium text-slate-500 mt-2">
            Durasi pengerjaan: {tryout.durasi} menit
            {Array.isArray(tryout.passingGrades) && tryout.passingGrades.length > 1 ? (
              <span className="ml-1.5">
                · PG:{" "}
                {tryout.passingGrades
                  .map((pg) => `${pg.nama_tipe_soal} ${pg.passing_grade}`)
                  .join(" | ")}
              </span>
            ) : (
              typeof tryout.passingGrade === "number" && (
                <span className="ml-1.5">
                  · Passing grade: {tryout.passingGrade}
                </span>
              )
            )}
          </p>
        </div>
        {remaining != null && (
          <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-primary-50 border border-primary-100 shadow-xs">
            <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center shrink-0">
              <Clock3 className="w-4 h-4" />
            </div>
            <div className="flex flex-col items-start">
              <span className="text-[11px] font-semibold text-primary-600 uppercase tracking-wider">
                Sisa Waktu
              </span>
              <span className="text-lg font-bold tabular-nums text-primary-700 leading-tight">
                {formatRemaining(Math.max(remaining, 0))}
              </span>
            </div>
          </div>
        )}
      </div>

      {soal.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 items-start">
          <div className="space-y-4">
            {(() => {
              const s = soal[currentIndex];
              if (!s) return null;
              return (
                <div
                  key={s.bank_soal_id}
                  className="bg-white border border-slate-100 rounded-2xl shadow-md p-5 md:p-6"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base md:text-lg font-bold text-slate-900">
                        Soal {currentIndex + 1}
                      </h2>
                      {s.nama_tipe_soal && (
                        <span className="px-2.5 py-0.5 rounded-full bg-primary-50 border border-primary-100 text-primary-700 text-xs font-semibold">
                          {s.nama_tipe_soal}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                      {currentIndex + 1} dari {soal.length}
                    </span>
                  </div>
                  <div
                    className="rich-content text-[15px] md:text-base text-slate-800 leading-[1.75] mb-5"
                    dangerouslySetInnerHTML={{ __html: s.soal }}
                  />
                  <div className="space-y-2.5">
                    {s.opsi.map((o) => {
                      const isSelected = answers[s.bank_soal_id] === o.label;
                      return (
                        <label
                          key={o.label}
                          className={`flex items-start gap-3 p-3.5 rounded-xl border transition cursor-pointer ${
                            isSelected
                              ? "border-primary-400 bg-primary-50/60 shadow-xs"
                              : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`soal-${s.bank_soal_id}`}
                            className="mt-1 accent-primary-600 shrink-0"
                            checked={isSelected}
                            onChange={() =>
                              handleAnswerChange(s.bank_soal_id, o.label)
                            }
                          />
                          <span className="text-slate-700 flex items-start gap-2 leading-relaxed min-w-0">
                            <span className="font-semibold text-sm md:text-[15px] text-slate-900 shrink-0">
                              {o.label}.
                            </span>
                            <span
                              className="rich-content rich-content--inline text-sm md:text-[15px] text-slate-700 leading-relaxed"
                              dangerouslySetInnerHTML={{ __html: o.konten }}
                            />
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            <div className="flex items-center justify-between">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === soal.length - 1}
                  onClick={() =>
                    setCurrentIndex((idx) => Math.min(soal.length - 1, idx + 1))
                  }
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Berikutnya
                </button>
                {currentIndex === soal.length - 1 && remaining !== 0 && !result && (
                  <button
                    type="button"
                    onClick={() => handleSubmit(false)}
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:opacity-60"
                  >
                    {submitting ? "Mengirim..." : "Kirim Jawaban"}
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-5 space-y-3">
            <div className="flex items-center gap-3 text-xs md:text-sm">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-primary-500 shrink-0" />
              <p className="text-slate-600">
                Sudah dikerjakan:{" "}
                <span className="font-semibold text-slate-900">{answeredCount}</span>
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs md:text-sm">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-slate-300 shrink-0" />
              <p className="text-slate-600">
                Belum dikerjakan:{" "}
                <span className="font-semibold text-slate-900">{unansweredCount}</span>
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                Nomor Soal
              </p>
              <div className="grid grid-cols-8 gap-2">
                {soal.map((item, idx) => {
                  const isActive = idx === currentIndex;
                  const isAnswered = !!answers[item.bank_soal_id];
                  return (
                    <button
                      key={item.bank_soal_id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`w-8 h-8 rounded-lg border text-xs font-semibold transition ${
                        isActive
                          ? "border-primary-600 bg-primary-600 text-white"
                          : isAnswered
                            ? "border-primary-200 bg-primary-50 text-primary-700"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-500">
          Belum ada soal yang terhubung ke tryout ini.
        </p>
      )}

      {result && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Link
              to={`/user/tryout/${id}`}
              className="text-sm text-primary-600 hover:text-primary-700 font-medium underline-offset-2 hover:underline"
            >
              ← Ke dashboard tryout
            </Link>
          </div>
          <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-5 md:p-6 space-y-5">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-900">
                Hasil Tryout
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Hasil tryout kamu adalah sebagai berikut:
              </p>
              <p
                className={`mt-2 text-sm md:text-base font-semibold ${
                  result.lulus ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {result.lulus
                  ? "Selamat, kamu lulus passing grade!"
                  : "Tetap semangat, kamu belum lulus passing grade."}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 text-center">
              <p className="text-sm md:text-base font-bold text-slate-900">
                {tryout.judul_tryout}
              </p>
              <p className="text-lg md:text-xl font-bold text-primary-700 mt-1">
                {result.totalScore} dari {result.maxScore}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Persentase: {result.percentage?.toFixed(1)}% · Benar:{" "}
                {result.correctCount} dari {result.totalQuestions} soal · Salah:{" "}
                {result.incorrectCount} · Kosong: {result.unansweredCount ?? 0}
              </p>
            </div>

            {Array.isArray(result.breakdownTipe) &&
              result.breakdownTipe.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {result.breakdownTipe.map((b) => (
                    <div
                      key={b.tipe_soal_id || b.nama_tipe_soal}
                      className={`rounded-2xl border p-4 text-center transition ${
                        b.passing_grade > 0
                          ? b.lulus
                            ? "border-emerald-200 bg-emerald-50/60"
                            : "border-rose-200 bg-rose-50/50"
                          : "border-slate-200 bg-slate-50/70"
                      }`}
                    >
                      <p className="text-sm md:text-base font-bold text-slate-900">
                        {b.nama_tipe_soal}
                      </p>
                      <p className="text-base md:text-lg font-semibold text-slate-800 mt-1">
                        {b.passing_grade > 0
                          ? `${b.score} dari ${b.passing_grade}`
                          : `${b.score} dari ${b.max_score}`}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Skor maks: {b.max_score} · {b.total_questions} soal
                      </p>
                      {b.passing_grade > 0 && (
                        <span
                          className={`inline-block mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            b.lulus
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {b.lulus ? "Lulus PG" : "Belum PG"}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <Link
                to={`/user/tryout/${id}`}
                className="px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 transition"
              >
                Selesai
              </Link>
            </div>
          </div>

          {Array.isArray(result.details) && result.details.length > 0 && (
            <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-5 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Pembahasan Soal</h2>
              {result.details.map((d, idx) => (
                <div
                  key={d.bank_soal_id}
                  className="border border-slate-200/80 rounded-xl p-4 bg-slate-50/70"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-base font-semibold text-slate-900">
                      Soal {idx + 1}
                    </p>
                    {d.nama_tipe_soal && (
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold">
                        {d.nama_tipe_soal}
                      </span>
                    )}
                  </div>
                  <div
                    className="rich-content text-sm md:text-[15px] text-slate-800 leading-relaxed mb-3"
                    dangerouslySetInnerHTML={{ __html: d.soal }}
                  />
                  <div className="flex flex-wrap gap-4 text-xs md:text-sm text-slate-700 mb-2">
                    <p>
                      Jawaban kamu:{" "}
                      <span className="font-semibold text-slate-900">
                        {d.jawaban_user || "-"}
                      </span>
                    </p>
                    <p>
                      Jawaban benar:{" "}
                      <span className="font-semibold text-emerald-700">
                        {d.jawaban_benar || "-"}
                      </span>
                    </p>
                  </div>
                  {d.pembahasan && (
                    <div className="mt-2 pt-2.5 border-t border-slate-200/70">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                        Pembahasan:
                      </p>
                      <div
                        className="rich-content text-sm text-slate-700 leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: d.pembahasan }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UserTryoutDetailPage;
