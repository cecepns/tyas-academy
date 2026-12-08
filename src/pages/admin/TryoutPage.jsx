import { useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import Select from "react-select";
import { Plus, Search, Pencil, Trash2, ArrowUp, ArrowDown, ArrowUpDown, X, GripVertical } from "lucide-react";
import api from "../../utils/apiClient";
import getFileBase from "../../utils/fileBase";
import { useToast } from "../../components/common/ToastContext";
import ConfirmModal from "../../components/common/ConfirmModal";

const TryoutPage = () => {
  const { show } = useToast();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [bankOptions, setBankOptions] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [openForm, setOpenForm] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [tipeFilter, setTipeFilter] = useState("all");
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      judul_tryout: "",
      slug: "",
      deskripsi: "",
      durasi: 60,
      soal_ids: [],
    },
  });

  const selectedSoalIds = watch("soal_ids") || [];

  const limit = 10;
  const fileBase = useMemo(() => getFileBase(), []);

  const bankOptionMap = useMemo(
    () => new Map(bankOptions.map((o) => [o.value, o])),
    [bankOptions]
  );

  const tipeOptions = useMemo(() => {
    const map = new Map();
    for (const opt of bankOptions) {
      if (opt.tipe_soal_id && !map.has(opt.tipe_soal_id)) {
        map.set(opt.tipe_soal_id, {
          id: opt.tipe_soal_id,
          label: opt.nama_tipe_soal || opt.kode_soal || `Tipe #${opt.tipe_soal_id}`,
        });
      }
    }
    return Array.from(map.values());
  }, [bankOptions]);

  const filteredBankOptions = useMemo(() => {
    if (tipeFilter === "all") return bankOptions;
    return bankOptions.filter((o) => String(o.tipe_soal_id) === String(tipeFilter));
  }, [bankOptions, tipeFilter]);

  const selectedCountsByTipe = useMemo(() => {
    const counts = new Map();
    for (const sid of selectedSoalIds) {
      const opt = bankOptionMap.get(sid);
      const label = opt?.nama_tipe_soal || "Lainnya";
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return Array.from(counts.entries());
  }, [selectedSoalIds, bankOptionMap]);

  const getTipeRank = (opt) => {
    const text = `${opt?.nama_tipe_soal || ""} ${opt?.kode_soal || ""}`.toUpperCase();
    if (text.includes("TWK")) return 0;
    if (text.includes("TIU")) return 1;
    if (text.includes("TKP")) return 2;
    return 3;
  };

  const sortSelectedBySkd = () => {
    const sorted = [...selectedSoalIds].sort((a, b) => {
      const optA = bankOptionMap.get(a);
      const optB = bankOptionMap.get(b);
      const rankDiff = getTipeRank(optA) - getTipeRank(optB);
      if (rankDiff !== 0) return rankDiff;
      return Number(a) - Number(b);
    });
    setValue("soal_ids", sorted, { shouldDirty: true });
    show("success", "Urutan soal disesuaikan: TWK → TIU → TKP");
  };

  const sortSelectedByIdAsc = () => {
    const sorted = [...selectedSoalIds].sort((a, b) => Number(a) - Number(b));
    setValue("soal_ids", sorted, { shouldDirty: true });
    show("success", "Urutan soal diurutkan dari yang terlama");
  };

  const reorderSoal = (fromIndex, toIndex) => {
    if (
      fromIndex == null ||
      toIndex == null ||
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= selectedSoalIds.length ||
      toIndex >= selectedSoalIds.length
    ) {
      return;
    }
    const next = [...selectedSoalIds];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setValue("soal_ids", next, { shouldDirty: true });
  };

  const moveSoal = (index, direction) => {
    reorderSoal(index, index + direction);
  };

  const removeSoalAt = (idToRemove) => {
    setValue(
      "soal_ids",
      selectedSoalIds.filter((sid) => sid !== idToRemove),
      { shouldDirty: true }
    );
  };

  const appendAllFromFilter = () => {
    if (tipeFilter === "all") return;
    const existing = new Set(selectedSoalIds);
    const toAdd = filteredBankOptions
      .filter((o) => !existing.has(o.value))
      .sort((a, b) => Number(a.value) - Number(b.value))
      .map((o) => o.value);
    if (toAdd.length === 0) {
      show("info", "Semua soal pada tipe ini sudah dipilih");
      return;
    }
    setValue("soal_ids", [...selectedSoalIds, ...toAdd], { shouldDirty: true });
    show("success", `${toAdd.length} soal ditambahkan ke urutan akhir`);
  };

  const loadBankSoal = async () => {
    try {
      const res = await api.get("/admin/bank-soal", {
        params: { page: 1, limit: 1000 },
      });
      setBankOptions(
        res.data.data.map((b) => {
          const plainText = String(b.soal || "")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          const preview =
            plainText.length > 80 ? `${plainText.slice(0, 80)}...` : plainText;
          return {
            value: b.id,
            label: `[#${b.id}] ${b.nama_tipe_soal || ""} – ${preview || "Soal #" + b.id}`,
            tipe_soal_id: b.tipe_soal_id,
            kode_soal: b.kode_soal || "",
            nama_tipe_soal: b.nama_tipe_soal || "Umum",
            preview: preview || `Soal #${b.id}`,
          };
        })
      );
    } catch {
      show("error", "Gagal memuat bank soal");
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/tryout", {
        params: { page, limit, search },
      });
      setItems(res.data.data);
      setTotal(res.data.total);
    } catch {
      show("error", "Gagal memuat tryout");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBankSoal();
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search]);

  const onAdd = () => {
    setEditingId(null);
    setBannerFile(null);
    setBannerPreview(null);
    setTipeFilter("all");
    reset({
      judul_tryout: "",
      slug: "",
      deskripsi: "",
      durasi: 60,
      soal_ids: [],
    });
    setOpenForm(true);
  };

  const onEdit = async (id) => {
    try {
      const res = await api.get(`/admin/tryout/${id}`);
      const data = res.data;
      setEditingId(id);
      setBannerFile(null);
      setBannerPreview(data.banner_image || null);
      setTipeFilter("all");
      reset({
        judul_tryout: data.judul_tryout,
        slug: data.slug,
        deskripsi: data.deskripsi || "",
        durasi: data.durasi,
        soal_ids: data.soal?.map((s) => s.bank_soal_id) || [],
      });
      setOpenForm(true);
    } catch {
      show("error", "Gagal mengambil detail tryout");
    }
  };

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      formData.append("judul_tryout", values.judul_tryout);
      if (values.slug) formData.append("slug", values.slug);
      formData.append("deskripsi", values.deskripsi || "");
      formData.append("durasi", String(values.durasi || 0));
      formData.append("soal_ids", JSON.stringify(values.soal_ids || []));
      if (bannerFile) formData.append("banner_image", bannerFile);
      if (editingId) {
        await api.put(`/admin/tryout/${editingId}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        show("success", "Tryout diperbarui");
      } else {
        await api.post("/admin/tryout", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        show("success", "Tryout ditambahkan");
      }
      // reset form & tutup modal
      setEditingId(null);
      setBannerFile(null);
      setBannerPreview(null);
      reset({
        judul_tryout: "",
        slug: "",
        deskripsi: "",
        durasi: 60,
        soal_ids: [],
      });
      setOpenForm(false);
      load();
    } catch (e) {
      show("error", e.response?.data?.message || "Gagal menyimpan tryout");
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/admin/tryout/${deleteId}`);
      show("success", "Tryout dihapus");
      setDeleteId(null);
      load();
    } catch {
      show("error", "Gagal menghapus tryout");
    }
  };

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            Manajemen Try Out
          </h1>
          <p className="text-sm md:text-base text-slate-500 mt-1 leading-relaxed">
            Atur judul, durasi, banner, dan daftar soal tryout.
          </p>
        </div>
        <button
          onClick={onAdd}
          className="inline-flex items-center gap-1 px-3 py-2 rounded bg-primary-600 text-white text-xs hover:bg-primary-700"
        >
          <Plus className="w-3 h-3" />
          Tryout Baru
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm">
        <div className="relative w-full max-w-xs">
          <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari judul / slug..."
            className="w-full pl-6 pr-2 py-1.5 rounded border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
        </div>
        <p className="text-slate-500">
          Total: <span className="font-semibold">{total}</span>
        </p>
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl shadow-md overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 text-left text-slate-600 font-semibold">
                  Judul
                </th>
                <th className="px-4 py-3 text-left text-slate-600 font-semibold">
                  Slug
                </th>
                <th className="px-4 py-3 text-left text-slate-600 font-semibold">
                  Durasi (menit)
                </th>
                <th className="px-4 py-3 text-right text-slate-600 font-semibold">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-4 text-center text-slate-400"
                  >
                    Memuat data...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-4 text-center text-slate-400"
                  >
                    Belum ada data.
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((item) => (
                  <tr key={item.id} className="border-t border-slate-50">
                    <td className="px-4 py-3">{item.judul_tryout}</td>
                    <td className="px-3 py-2 text-slate-500">{item.slug}</td>
                    <td className="px-3 py-2 text-slate-500">{item.durasi}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        onClick={() => onEdit(item.id)}
                        className="inline-flex items-center justify-center w-7 h-7 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 mr-1"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setDeleteId(item.id)}
                        className="inline-flex items-center justify-center w-7 h-7 rounded border border-red-100 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-500">
        <p>
          Halaman {page} dari {totalPages}
        </p>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            className="px-2 py-1 rounded border border-slate-200 disabled:opacity-50"
          >
            Sebelumnya
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            className="px-2 py-1 rounded border border-slate-200 disabled:opacity-50"
          >
            Berikutnya
          </button>
        </div>
      </div>

      {openForm && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 !mt-0">
          <div className="bg-white w-full max-w-4xl rounded-xl shadow-xl border border-slate-100 p-5 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-slate-900">
                {editingId ? "Edit Tryout" : "Tambah Tryout"}
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpenForm(false);
                  setEditingId(null);
                }}
                className="px-2 py-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px]"
              >
                Tutup
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 text-slate-700">
                    Judul Tryout
                  </label>
                  <input
                    className="w-full px-2 py-1.5 rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    {...register("judul_tryout", {
                      required: "Judul wajib diisi",
                    })}
                  />
                  {errors.judul_tryout && (
                    <p className="text-[11px] text-red-500 mt-1">
                      {errors.judul_tryout.message}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400 mt-1">
                    Slug akan digenerate otomatis dari judul jika dikosongkan.
                  </p>
                </div>
                <div>
                  <label className="block mb-1 text-slate-700">
                    Slug (opsional)
                  </label>
                  <input
                    className="w-full px-2 py-1.5 rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    {...register("slug")}
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block mb-1 text-slate-700">
                    Deskripsi Tryout
                  </label>
                  <textarea
                    rows={3}
                    className="w-full px-2 py-1.5 rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    {...register("deskripsi")}
                  />
                </div>
                <div>
                  <label className="block mb-1 text-slate-700">
                    Durasi (menit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    className="w-full px-2 py-1.5 rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    {...register("durasi", {
                      required: "Durasi wajib diisi",
                    })}
                  />
                  {errors.durasi && (
                    <p className="text-[11px] text-red-500 mt-1">
                      {errors.durasi.message}
                    </p>
                  )}
                  <div className="mt-3">
                    <label className="block mb-1 text-slate-700">
                      Banner Image (opsional)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        setBannerFile(e.target.files?.[0] || null)
                      }
                      className="block w-full text-[11px] text-slate-500 file:mr-2 file:px-2 file:py-1.5 file:rounded file:border-0 file:bg-slate-100 file:text-slate-700"
                    />
                    {bannerPreview && (
                      <img
                        src={`${fileBase}${bannerPreview}`}
                        alt="Banner tryout"
                        className="mt-2 h-20 rounded border border-slate-100 object-cover"
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-slate-700 font-medium">
                    List Soal Tryout
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      value={tipeFilter}
                      onChange={(e) => setTipeFilter(e.target.value)}
                      className="px-2 py-1 rounded border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary-500"
                    >
                      <option value="all">Semua Tipe Soal</option>
                      {tipeOptions.map((t) => (
                        <option key={t.id} value={String(t.id)}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    {tipeFilter !== "all" && (
                      <button
                        type="button"
                        onClick={appendAllFromFilter}
                        className="px-2.5 py-1 rounded bg-primary-50 border border-primary-200 text-primary-700 hover:bg-primary-100 text-xs font-medium"
                      >
                        + Tambah Semua ({filteredBankOptions.length})
                      </button>
                    )}
                  </div>
                </div>
                <Controller
                  name="soal_ids"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      isMulti
                      options={filteredBankOptions}
                      placeholder="Pilih soal dari bank soal (soal baru masuk ke urutan akhir)"
                      classNamePrefix="rs"
                      onChange={(opts) =>
                        field.onChange((opts || []).map((o) => o.value))
                      }
                      value={(field.value || [])
                        .map((sid) => bankOptionMap.get(sid))
                        .filter(Boolean)}
                    />
                  )}
                />
                <p className="text-[11px] text-slate-400">
                  Soal baru yang Anda pilih akan ditambahkan ke urutan terakhir. Anda bisa drag &amp; drop, memilih nomor urut langsung, atau memakai tombol urut di bawah.
                </p>

                {selectedSoalIds.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-800">
                          Urutan Soal ({selectedSoalIds.length} soal):
                        </span>
                        {selectedCountsByTipe.map(([label, count]) => (
                          <span
                            key={label}
                            className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-medium text-slate-700"
                          >
                            {label}: {count}
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={sortSelectedBySkd}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-600 text-white hover:bg-primary-700 text-[11px] font-medium"
                        >
                          <ArrowUpDown className="w-3 h-3" />
                          Urutkan TWK → TIU → TKP
                        </button>
                        <button
                          type="button"
                          onClick={sortSelectedByIdAsc}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 text-[11px] font-medium"
                        >
                          Urutkan ID ↑
                        </button>
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                      {selectedSoalIds.map((sid, idx) => {
                        const opt = bankOptionMap.get(sid);
                        const isDragging = dragIndex === idx;
                        const isDragOver = dragOverIndex === idx && dragIndex !== idx;
                        return (
                          <div
                            key={sid}
                            draggable
                            onDragStart={(e) => {
                              setDragIndex(idx);
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", String(idx));
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.dataTransfer.dropEffect = "move";
                              if (dragOverIndex !== idx) setDragOverIndex(idx);
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              reorderSoal(dragIndex, idx);
                              setDragIndex(null);
                              setDragOverIndex(null);
                            }}
                            onDragEnd={() => {
                              setDragIndex(null);
                              setDragOverIndex(null);
                            }}
                            className={`flex items-center gap-2 bg-white border rounded-lg px-2.5 py-1.5 text-xs transition select-none ${
                              isDragging
                                ? "opacity-45 border-primary-300"
                                : isDragOver
                                  ? "border-primary-500 ring-2 ring-primary-200 bg-primary-50/40"
                                  : "border-slate-200/80 hover:border-slate-300"
                            }`}
                          >
                            <span
                              className="text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing shrink-0"
                              title="Geser (drag & drop) untuk ubah urutan"
                            >
                              <GripVertical className="w-4 h-4" />
                            </span>
                            <select
                              value={idx}
                              onChange={(e) =>
                                reorderSoal(idx, Number(e.target.value))
                              }
                              aria-label={`Pilih nomor urut untuk soal ${idx + 1}`}
                              title="Pilih nomor urut"
                              className="font-semibold text-primary-700 bg-primary-50 border border-primary-200 rounded-md px-1.5 py-0.5 text-xs shrink-0 cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary-500"
                            >
                              {selectedSoalIds.map((_, posIdx) => (
                                <option key={posIdx} value={posIdx}>
                                  #{posIdx + 1}
                                </option>
                              ))}
                            </select>
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[11px] shrink-0">
                              {opt?.nama_tipe_soal || "Soal"}
                            </span>
                            <span className="flex-1 truncate text-slate-700">
                              {opt?.preview || `Bank Soal #${sid}`}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveSoal(idx, -1)}
                                className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                                title="Naikkan urutan"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === selectedSoalIds.length - 1}
                                onClick={() => moveSoal(idx, 1)}
                                className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                                title="Turunkan urutan"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeSoalAt(sid)}
                                className="p-1 rounded border border-red-100 text-red-500 hover:bg-red-50"
                                title="Hapus dari tryout"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpenForm(false);
                    setEditingId(null);
                  }}
                  className="px-3 py-1.5 rounded border border-slate-200 text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 rounded bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60"
                >
                  {isSubmitting ? "Menyimpan..." : "Simpan Tryout"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteId}
        title="Hapus Tryout"
        description="Yakin ingin menghapus tryout ini beserta daftar soalnya?"
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
};

export default TryoutPage;

