import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Users, History, Trophy, Play, BarChart3, BookOpen, X } from "lucide-react";
import api from "../../utils/apiClient";
import getFileBase from "../../utils/fileBase";
import { useToast } from "../../components/common/ToastContext";

const formatDate = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const UserTryoutDashboardPage = () => {
  const { id } = useParams();
  const { show } = useToast();
  const fileBase = getFileBase();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statistikHasilId, setStatistikHasilId] = useState(null);
  const [pembahasanDetail, setPembahasanDetail] = useState(null);
  const [pembahasanLoading, setPembahasanLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/user/tryout/${id}/dashboard`);
        setData(res.data);
        if (res.data?.attempts?.length > 0) {
          setStatistikHasilId(res.data.attempts[0].id);
        }
      } catch (e) {
        show(
          "error",
          e.response?.data?.message || "Gagal memuat dashboard tryout",
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, show]);

  const openPembahasan = async (hasilId) => {
    setPembahasanLoading(true);
    setPembahasanDetail(null);
    try {
      const res = await api.get(`/user/tryout/${id}/hasil/${hasilId}`);
      setPembahasanDetail(res.data);
    } catch (e) {
      show(
        "error",
        e.response?.data?.message || "Gagal memuat pembahasan",
      );
    } finally {
      setPembahasanLoading(false);
    }
  };

  const closePembahasan = () => {
    setPembahasanDetail(null);
  };

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-500">Memuat dashboard tryout...</p>
      </div>
    );
  }

  const { tryout, total_peserta, my_rank, attempts, leaderboard } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-4">
        {tryout.banner_image && (
          <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-100 flex-shrink-0">
            <img
              src={`${fileBase}${tryout.banner_image}`}
              alt={tryout.judul_tryout}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            {tryout.judul_tryout}
          </h1>
          {tryout.deskripsi && (
            <p className="text-sm md:text-base text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
              {tryout.deskripsi}
            </p>
          )}
          <p className="text-xs md:text-sm font-medium text-slate-500 mt-1.5">
            Durasi: {tryout.durasi} menit
          </p>
        </div>
      </div>

      {/* Card 1: Total peserta + Mulai tryout */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-md overflow-hidden">
        <div className="p-5">
          <div className="flex items-center gap-2 text-slate-700 mb-2">
            <Users className="w-5 h-5 text-primary-500" />
            <span className="text-base md:text-lg font-semibold text-slate-900">Total Peserta</span>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-slate-900">
            {total_peserta} peserta
          </p>
          <Link
            to={`/user/tryout/${id}/kerjakan`}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 transition"
          >
            <Play className="w-4 h-4" />
            Mulai tryout
          </Link>
        </div>
      </div>

      {/* Card 2: Riwayat pengerjaan */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-md overflow-hidden">
        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-slate-700">
              <History className="w-5 h-5 text-primary-500" />
              <span className="text-base md:text-lg font-semibold text-slate-900">Riwayat Pengerjaan &amp; Pembahasan</span>
              <span className="text-xs md:text-sm text-slate-500 font-normal">
                (Total: {attempts.length} kali)
              </span>
            </div>
            <Link
              to="/user/hasil-tryout"
              className="text-xs sm:text-sm text-primary-600 hover:text-primary-700 font-medium hover:underline"
            >
              Semua Hasil Try Out →
            </Link>
          </div>

          <div className="mb-4 p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-blue-800 flex items-start gap-2">
            <BookOpen className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p>
              Hasil tryout dan pembahasan tersimpan secara permanen. Anda dapat meninjau statistik dan kunci pembahasan kapan saja setelah login tanpa perlu mengerjakan ulang.
            </p>
          </div>

          {attempts.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">
              Belum ada riwayat. Klik &quot;Mulai tryout&quot; untuk mengerjakan.
            </p>
          ) : (
            <ul className="space-y-3">
              {attempts.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 px-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {formatDate(a.created_at)} · {formatTime(a.created_at)}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Skor: <strong className="text-slate-800">{a.total_score}/{a.max_score}</strong> ({Number(a.percentage).toFixed(1)}%)
                      {a.lulus ? (
                        <span className="ml-2 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 font-medium">Lulus</span>
                      ) : (
                        <span className="ml-2 px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 font-medium">Belum lulus</span>
                      )}
                    </p>
                    {Array.isArray(a.breakdown_tipe) && a.breakdown_tipe.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        {a.breakdown_tipe.map((b) => (
                          <span
                            key={b.tipe_soal_id || b.nama_tipe_soal}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                              b.passing_grade > 0
                                ? b.lulus
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-white text-slate-700 border-slate-200"
                            }`}
                          >
                            <span className="font-semibold">{b.nama_tipe_soal}:</span>
                            <span>
                              {b.score}/{b.max_score}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setStatistikHasilId(statistikHasilId === a.id ? null : a.id)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      Statistik
                    </button>
                    <button
                      type="button"
                      onClick={() => openPembahasan(a.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary-600 text-xs font-medium text-white hover:bg-primary-700 shadow-xs transition"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Lihat Pembahasan
                    </button>
                  </div>
                  {statistikHasilId === a.id && (
                    <div className="w-full mt-2 pt-3 border-t border-slate-200">
                      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4 bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
                        {/* Left: Skor Akhir + Keterangan + Ranking */}
                        <div className="flex flex-col items-center justify-center text-center p-3 rounded-xl bg-slate-50/70 border border-slate-100 space-y-2.5">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Skor Akhir
                            </p>
                            <p className="text-3xl md:text-4xl font-bold text-primary-600 mt-0.5 leading-none">
                              {a.total_score}
                            </p>
                            <p className="text-xs text-slate-400 mt-1">
                              dari {a.max_score} ({Number(a.percentage).toFixed(1)}%)
                            </p>
                          </div>

                          <div className="w-full border-t border-slate-200/70 pt-2.5 space-y-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Keterangan
                            </p>
                            <span
                              className={`inline-block px-3.5 py-1 rounded-lg text-xs font-bold tracking-wide uppercase ${
                                a.lulus
                                  ? "bg-emerald-600 text-white"
                                  : "bg-rose-600 text-white"
                              }`}
                            >
                              {a.lulus ? "Lulus" : "Tidak Lulus"}
                            </span>
                            {my_rank != null && total_peserta > 0 && (
                              <div className="pt-1">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 text-[11px] font-semibold">
                                  <Trophy className="w-3 h-3" />
                                  Ranking {my_rank} dari {total_peserta} Peserta
                                </span>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => openPembahasan(a.id)}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary-600 text-white text-xs font-semibold hover:bg-primary-700 transition"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            Lihat Kunci Jawaban
                          </button>
                        </div>

                        {/* Right: Ringkasan Nilai per Tipe & Passing Grade */}
                        <div className="flex flex-col justify-between space-y-3">
                          <div>
                            <p className="text-sm font-bold text-slate-900 mb-2.5">
                              Ringkasan Nilai
                            </p>
                            {Array.isArray(a.breakdown_tipe) &&
                            a.breakdown_tipe.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                {a.breakdown_tipe.map((b) => {
                                  const pct = b.max_score
                                    ? Math.min(
                                        100,
                                        Math.round((b.score / b.max_score) * 100)
                                      )
                                    : 0;
                                  return (
                                    <div
                                      key={b.tipe_soal_id || b.nama_tipe_soal}
                                      className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-slate-900">
                                          {b.nama_tipe_soal}
                                        </span>
                                        <span className="text-xs sm:text-sm font-semibold text-slate-700">
                                          {b.score}{" "}
                                          <span className="text-slate-400 font-normal">
                                            / {b.max_score}
                                          </span>
                                        </span>
                                      </div>
                                      <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                                        <div
                                          className={`h-full rounded-full transition-all ${
                                            b.passing_grade > 0
                                              ? b.lulus
                                                ? "bg-emerald-500"
                                                : "bg-primary-500"
                                              : "bg-primary-500"
                                          }`}
                                          style={{ width: `${pct}%` }}
                                        />
                                      </div>
                                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                                        <span>{b.total_questions} soal</span>
                                        {b.passing_grade > 0 && (
                                          <span
                                            className={`font-semibold ${
                                              b.lulus
                                                ? "text-emerald-600"
                                                : "text-rose-600"
                                            }`}
                                          >
                                            {b.lulus ? "Lulus PG" : "Belum PG"}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500">
                                Ringkasan per tipe soal belum tersedia.
                              </p>
                            )}
                          </div>

                          <div className="border-t border-slate-100 pt-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                            <div>
                              <p className="font-semibold text-slate-800 mb-0.5">
                                Passing Grade
                              </p>
                              <p className="text-slate-500">
                                {Array.isArray(a.breakdown_tipe) &&
                                a.breakdown_tipe.length > 0
                                  ? a.breakdown_tipe
                                      .map(
                                        (b) =>
                                          `${b.nama_tipe_soal} = ${b.passing_grade}`
                                      )
                                      .join("  |  ")
                                  : "-"}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-slate-600">
                              <span>
                                Benar/Salah:{" "}
                                <strong className="text-slate-800">
                                  {a.correct_count ?? 0}/{a.incorrect_count ?? 0}
                                </strong>
                              </span>
                              <span>
                                Kosong:{" "}
                                <strong className="text-slate-800">
                                  {a.unanswered_count ?? 0}
                                </strong>
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Card 3: Leaderboard */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-md overflow-hidden">
        <div className="p-5">
          <div className="flex items-center gap-2 text-slate-700 mb-3">
            <Trophy className="w-5 h-5 text-primary-500" />
            <span className="text-base md:text-lg font-semibold text-slate-900">Leaderboard</span>
          </div>
          {leaderboard.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">
              Belum ada skor. Jadilah yang pertama mengerjakan.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-600">
                    <th className="pb-2 pr-2 font-medium">Peringkat</th>
                    <th className="pb-2 pr-2 font-medium">Nama</th>
                    <th className="pb-2 pr-2 font-medium text-right">Skor</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((row, idx) => (
                    <tr
                      key={row.user_id}
                      className="border-b border-slate-100 text-slate-800"
                    >
                      <td className="py-2.5 pr-2 font-medium">
                        #{idx + 1}
                      </td>
                      <td className="py-2.5 pr-2">{row.name}</td>
                      <td className="py-2.5 text-right font-medium">
                        {row.total_score}/{row.max_score} ({Number(row.percentage).toFixed(1)}%)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal Pembahasan */}
      {pembahasanLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 shadow-xl text-slate-700 text-sm font-medium flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
            Memuat pembahasan...
          </div>
        </div>
      )}
      {pembahasanDetail && !pembahasanLoading && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm !mt-0 !mt-0"
          onClick={closePembahasan}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[88vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Pembahasan Try Out
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dikerjakan pada {formatDate(pembahasanDetail.created_at)} pukul {formatTime(pembahasanDetail.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={closePembahasan}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 sm:px-5 py-3 bg-white border-b border-slate-100 space-y-2 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold text-slate-900">
                  Skor: {pembahasanDetail.total_score}/{pembahasanDetail.max_score} (
                  {Number(pembahasanDetail.percentage).toFixed(1)}%)
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-semibold ${pembahasanDetail.lulus
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                    }`}
                >
                  {pembahasanDetail.lulus ? "Lulus Passing Grade" : "Belum Lulus"}
                </span>
                <span className="text-slate-600">
                  Benar: <strong className="text-emerald-600">{pembahasanDetail.correct_count ?? 0}</strong> · Salah:{" "}
                  <strong className="text-rose-600">{pembahasanDetail.incorrect_count ?? 0}</strong>
                </span>
              </div>
              {Array.isArray(pembahasanDetail.breakdown_tipe) &&
                pembahasanDetail.breakdown_tipe.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {pembahasanDetail.breakdown_tipe.map((b) => (
                      <span
                        key={b.tipe_soal_id || b.nama_tipe_soal}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                          b.passing_grade > 0
                            ? b.lulus
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        <span className="font-semibold">{b.nama_tipe_soal}:</span>
                        <span>
                          {b.score}/{b.max_score} (PG {b.passing_grade})
                        </span>
                      </span>
                    ))}
                  </div>
                )}
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 bg-slate-50/50">
              {!Array.isArray(pembahasanDetail.details) ||
              pembahasanDetail.details.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center text-sm text-slate-500">
                  Tidak ada data soal untuk pembahasan ini.
                </div>
              ) : (
                pembahasanDetail.details.map((d, idx) => {
                  const isBenar =
                    d.jawaban_user &&
                    d.jawaban_benar &&
                    d.jawaban_user.trim().toUpperCase() ===
                      d.jawaban_benar.trim().toUpperCase();

                  return (
                    <div
                      key={d.bank_soal_id || idx}
                      className={`border rounded-2xl p-4 sm:p-5 bg-white shadow-xs ${
                        isBenar ? "border-emerald-200" : "border-rose-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 text-sm">
                            Soal {idx + 1}
                          </span>
                          {d.nama_tipe_soal && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                              {d.nama_tipe_soal}
                            </span>
                          )}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            isBenar
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {isBenar ? "Benar" : "Salah"}
                        </span>
                      </div>

                      <div
                        className="rich-content mb-3 text-slate-800 text-sm md:text-[15px] leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: d.soal }}
                      />

                      {/* Options */}
                      {Array.isArray(d.opsi) && d.opsi.length > 0 && (
                        <div className="space-y-1.5 mb-3">
                          {d.opsi.map((o) => {
                            const isUserChoice =
                              d.jawaban_user &&
                              d.jawaban_user.trim().toUpperCase() ===
                                o.label.trim().toUpperCase();
                            const isCorrectChoice =
                              d.jawaban_benar &&
                              d.jawaban_benar.trim().toUpperCase() ===
                                o.label.trim().toUpperCase();

                            return (
                              <div
                                key={o.label}
                                className={`px-3 py-2 rounded-xl text-xs sm:text-sm flex items-start gap-2 border ${
                                  isCorrectChoice
                                    ? "bg-emerald-50/80 border-emerald-300 text-emerald-950 font-medium"
                                    : isUserChoice
                                    ? "bg-rose-50/80 border-rose-300 text-rose-950"
                                    : "bg-slate-50 border-slate-100 text-slate-700"
                                }`}
                              >
                                <span className="font-bold shrink-0">
                                  {o.label}.
                                </span>
                                <div
                                  className="rich-content rich-content--inline flex-1"
                                  dangerouslySetInnerHTML={{
                                    __html: o.konten,
                                  }}
                                />
                                {isCorrectChoice && (
                                  <span className="ml-auto shrink-0 font-semibold text-emerald-700 text-[10px] bg-emerald-100 px-2 py-0.5 rounded-md">
                                    Kunci Benar
                                  </span>
                                )}
                                {isUserChoice && !isCorrectChoice && (
                                  <span className="ml-auto shrink-0 font-semibold text-rose-700 text-[10px] bg-rose-100 px-2 py-0.5 rounded-md">
                                    Jawaban Kamu
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-2 text-xs mb-3">
                        <div
                          className={`p-2.5 rounded-xl border ${
                            isBenar
                              ? "bg-emerald-50/60 border-emerald-200 text-emerald-900"
                              : "bg-rose-50/60 border-rose-200 text-rose-900"
                          }`}
                        >
                          <span className="font-semibold block text-[11px] uppercase tracking-wider mb-0.5 opacity-75">
                            Jawaban Anda:
                          </span>
                          <span className="text-sm font-bold">
                            {d.jawaban_user
                              ? `${d.jawaban_user}`
                              : "(Tidak Dijawab)"}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl border bg-emerald-50/60 border-emerald-200 text-emerald-900">
                          <span className="font-semibold block text-[11px] uppercase tracking-wider mb-0.5 opacity-75">
                            Kunci Jawaban:
                          </span>
                          <span className="text-sm font-bold">
                            {d.jawaban_benar || "-"}
                          </span>
                        </div>
                      </div>

                      {d.pembahasan && (
                        <div className="mt-3 pt-3 border-t border-slate-100 bg-amber-50/40 -mx-4 -mb-4 sm:-mx-5 sm:-mb-5 p-4 rounded-b-2xl">
                          <p className="font-semibold text-xs text-amber-900 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                            Pembahasan:
                          </p>
                          <div
                            className="rich-content text-slate-700 text-xs sm:text-sm leading-relaxed"
                            dangerouslySetInnerHTML={{ __html: d.pembahasan }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-white flex justify-end">
              <button
                type="button"
                onClick={closePembahasan}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium transition"
              >
                Tutup Pembahasan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserTryoutDashboardPage;
