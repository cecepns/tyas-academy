import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import Select from "react-select";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import api from "../../utils/apiClient";
import getFileBase from "../../utils/fileBase";
import { useToast } from "../../components/common/ToastContext";
import ConfirmModal from "../../components/common/ConfirmModal";

const PaketPage = () => {
  const { show } = useToast();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [openForm, setOpenForm] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const fileInputRef = useRef(null);
  const [bimbelOptions, setBimbelOptions] = useState([]);
  const [materiOptions, setMateriOptions] = useState([]);
  const [tryoutOptions, setTryoutOptions] = useState([]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      nama_paket: "",
      slug: "",
      harga: "",
      durasi_aktif: 0,
      fitur_paket: "",
      is_active: true,
      bimbel_ids: [],
      materi_ids: [],
      tryout_ids: [],
    },
  });

  const limit = 10;

  const fileBase = useMemo(() => getFileBase(), []);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/paket", {
        params: {
          page,
          limit,
          search,
          status: statusFilter !== "all" ? statusFilter : undefined,
        },
      });
      setItems(res.data.data);
      setTotal(res.data.total);
    } catch {
      show("error", "Gagal memuat paket");
    } finally {
      setLoading(false);
    }
  };

  const loadRelations = async () => {
    try {
      const [bRes, mRes, tRes] = await Promise.all([
        api.get("/admin/bimbel", { params: { page: 1, limit: 1000 } }),
        api.get("/admin/materi", { params: { page: 1, limit: 1000 } }),
        api.get("/admin/tryout", { params: { page: 1, limit: 1000 } }),
      ]);
      setBimbelOptions(
        bRes.data.data.map((b) => ({
          value: b.id,
          label: b.judul_bimbel,
        }))
      );
      setMateriOptions(
        mRes.data.data.map((m) => ({
          value: m.id,
          label: m.judul_materi,
        }))
      );
      setTryoutOptions(
        tRes.data.data.map((t) => ({
          value: t.id,
          label: t.judul_tryout,
        }))
      );
    } catch {
      show("error", "Gagal memuat data relasi paket");
    }
  };

  useEffect(() => {
    loadRelations();
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, statusFilter]);

  const onAdd = () => {
    setEditingId(null);
    setCoverFile(null);
    setCoverPreview(null);
    setRemoveCover(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    reset({
      nama_paket: "",
      slug: "",
      harga: "",
      durasi_aktif: 0,
      fitur_paket: "",
      is_active: true,
      bimbel_ids: [],
      materi_ids: [],
      tryout_ids: [],
    });
    setOpenForm(true);
  };

  const onEdit = async (id) => {
    try {
      const res = await api.get(`/admin/paket/${id}`);
      const data = res.data;
      setEditingId(id);
      setCoverFile(null);
      setCoverPreview(data.cover_image || null);
      setRemoveCover(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      reset({
        nama_paket: data.nama_paket,
        slug: data.slug,
        harga: data.harga,
        durasi_aktif: data.durasi_aktif,
        fitur_paket: data.fitur_paket || "",
        is_active: data.is_active !== 0 && data.is_active !== false,
        bimbel_ids: (data.bimbel || []).map((b) => b.id),
        materi_ids: (data.materi || []).map((m) => m.id),
        tryout_ids: (data.tryout || []).map((t) => t.id),
      });
      setOpenForm(true);
    } catch {
      show("error", "Gagal mengambil detail paket");
    }
  };

  const handleToggleStatus = async (item) => {
    const nextStatus =
      item.is_active === 0 || item.is_active === false ? 1 : 0;
    setTogglingId(item.id);
    try {
      await api.patch(`/admin/paket/${item.id}/status`, {
        is_active: nextStatus,
      });
      setItems((prev) =>
        prev.map((it) =>
          it.id === item.id ? { ...it, is_active: nextStatus } : it
        )
      );
      show(
        "success",
        `Paket "${item.nama_paket}" berhasil diubah menjadi ${
          nextStatus === 1 ? "Aktif" : "Nonaktif"
        }`
      );
    } catch (err) {
      show(
        "error",
        err.response?.data?.message || "Gagal mengubah status paket"
      );
    } finally {
      setTogglingId(null);
    }
  };

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      formData.append("nama_paket", values.nama_paket);
      if (values.slug) formData.append("slug", values.slug);
      formData.append("harga", String(values.harga));
      formData.append("durasi_aktif", String(values.durasi_aktif || 0));
      formData.append("fitur_paket", values.fitur_paket || "");
      formData.append("is_active", values.is_active ? "1" : "0");
      formData.append("bimbel_ids", JSON.stringify(values.bimbel_ids || []));
      formData.append("materi_ids", JSON.stringify(values.materi_ids || []));
      formData.append("tryout_ids", JSON.stringify(values.tryout_ids || []));
      if (coverFile) {
        formData.append("cover_image", coverFile);
      } else if (removeCover) {
        formData.append("remove_cover", "true");
      }
      if (editingId) {
        await api.put(`/admin/paket/${editingId}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        show("success", "Paket diperbarui");
      } else {
        await api.post("/admin/paket", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        show("success", "Paket ditambahkan");
      }
      // reset form & tutup modal
      setEditingId(null);
      setCoverFile(null);
      setCoverPreview(null);
      setRemoveCover(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      reset({
        nama_paket: "",
        slug: "",
        harga: "",
        durasi_aktif: 0,
        fitur_paket: "",
        is_active: true,
        bimbel_ids: [],
        materi_ids: [],
        tryout_ids: [],
      });
      setOpenForm(false);
      load();
    } catch (e) {
      show("error", e.response?.data?.message || "Gagal menyimpan paket");
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/admin/paket/${deleteId}`);
      show("success", "Paket dihapus");
      setDeleteId(null);
      load();
    } catch {
      show("error", "Gagal menghapus paket");
    }
  };

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            Manajemen Paket
          </h1>
          <p className="text-sm md:text-base text-slate-500 mt-1 leading-relaxed">
            Atur paket bimbel, harga, durasi, fitur, dan konten (bimbel, materi, tryout).
          </p>
        </div>
        <button
          onClick={onAdd}
          className="inline-flex items-center gap-1 px-3 py-2 rounded bg-primary-600 text-white text-xs hover:bg-primary-700"
        >
          <Plus className="w-3 h-3" />
          Paket Baru
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama paket / slug..."
              className="w-full pl-7 pr-2 py-1.5 rounded border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500 bg-white"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            />
          </div>
          <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded border border-slate-200 text-xs">
            {[
              { key: "all", label: "Semua" },
              { key: "active", label: "Aktif" },
              { key: "inactive", label: "Nonaktif" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setPage(1);
                  setStatusFilter(tab.key);
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                  statusFilter === tab.key
                    ? "bg-white text-slate-800 shadow-xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-slate-500 text-xs">
          Total: <span className="font-semibold text-slate-700">{total}</span>
        </p>
      </div>

      <div className="bg-white border border-slate-100 rounded-lg shadow-sm">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 text-left text-slate-600 font-semibold">
                  Nama Paket
                </th>
                <th className="px-4 py-3 text-left text-slate-600 font-semibold">
                  Harga
                </th>
                <th className="px-4 py-3 text-left text-slate-600 font-semibold">
                  Durasi Aktif (hari)
                </th>
                <th className="px-4 py-3 text-left text-slate-600 font-semibold">
                  Status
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
                    colSpan={5}
                    className="px-3 py-4 text-center text-slate-400"
                  >
                    Memuat data...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-4 text-center text-slate-400"
                  >
                    Belum ada data.
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((item) => (
                  <tr key={item.id} className="border-t border-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{item.nama_paket}</td>
                    <td className="px-3 py-2 text-slate-600">
                      Rp {item.harga?.toLocaleString?.("id-ID") ?? item.harga}
                    </td>
                    <td className="px-3 py-2 text-slate-500">
                      {item.durasi_aktif === 0
                        ? "Selamanya"
                        : `${item.durasi_aktif} hari`}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item)}
                        disabled={togglingId === item.id}
                        title="Klik untuk mengubah status paket"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                          item.is_active !== 0 && item.is_active !== false
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                        } ${
                          togglingId === item.id ? "opacity-50 pointer-events-none" : ""
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.is_active !== 0 && item.is_active !== false
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          }`}
                        />
                        {item.is_active !== 0 && item.is_active !== false
                          ? "Aktif"
                          : "Nonaktif"}
                      </button>
                    </td>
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
          <div className="bg-white w-full max-w-5xl rounded-xl shadow-xl border border-slate-100 p-5 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-slate-900">
                {editingId ? "Edit Paket" : "Tambah Paket"}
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
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Card 1: Informasi Paket */}
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-800 mb-1">
                  Informasi Paket
                </p>
                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 text-slate-700">
                      Nama Paket
                    </label>
                    <input
                      className="w-full px-2 py-1.5 rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      {...register("nama_paket", {
                        required: "Nama paket wajib diisi",
                      })}
                    />
                    {errors.nama_paket && (
                      <p className="text-[11px] text-red-500 mt-1">
                        {errors.nama_paket.message}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-1">
                      Slug akan digenerate otomatis dari nama jika dikosongkan.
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
                  <div>
                    <label className="block mb-1 text-slate-700">
                      Harga (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      className="w-full px-2 py-1.5 rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      {...register("harga", {
                        required: "Harga wajib diisi",
                      })}
                    />
                    {errors.harga && (
                      <p className="text-[11px] text-red-500 mt-1">
                        {errors.harga.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block mb-1 text-slate-700">
                      Durasi Aktif (hari)
                    </label>
                    <input
                      type="number"
                      min={0}
                      className="w-full px-2 py-1.5 rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      {...register("durasi_aktif")}
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Isi 0 jika akses selamanya.
                    </p>
                  </div>
                  <div>
                    <label className="block mb-1 text-slate-700">
                      Cover Image (opsional)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setCoverFile(file);
                        setRemoveCover(false);
                        if (file) {
                          setCoverPreview(URL.createObjectURL(file));
                        }
                      }}
                      className="block w-full text-[11px] text-slate-500 file:mr-2 file:px-2 file:py-1.5 file:rounded file:border-0 file:bg-slate-100 file:text-slate-700"
                    />
                    {coverPreview && (
                      <div className="mt-2 flex items-start gap-3">
                        <img
                          src={
                            coverPreview.startsWith("blob:")
                              ? coverPreview
                              : `${fileBase}${coverPreview}`
                          }
                          alt="Cover paket"
                          className="h-20 w-32 rounded-lg border border-slate-200 object-cover shadow-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setCoverFile(null);
                            setCoverPreview(null);
                            setRemoveCover(true);
                            if (fileInputRef.current) fileInputRef.current.value = "";
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 bg-rose-50 hover:bg-rose-100 text-[11px] font-medium transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus Gambar
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="mt-0.5 w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-slate-300"
                      {...register("is_active")}
                    />
                    <div>
                      <span className="text-xs font-semibold text-slate-800">
                        Status Paket Aktif
                      </span>
                      <p className="text-[11px] text-slate-500">
                        Jika dinonaktifkan, paket tidak akan ditampilkan di halaman depan (Home) dan halaman katalog layanan publik.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Card 2: Fitur Paket */}
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-800 mb-1">
                  Fitur Paket
                </p>
                <p className="text-[11px] text-slate-500">
                  Tulis fitur paket dalam bentuk list (satu baris satu poin).
                </p>
                <textarea
                  rows={4}
                  className="w-full px-2 py-1.5 rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  placeholder={"1. Akses selamanya\n2. Bisa dikerjakan berulang"}
                  {...register("fitur_paket")}
                />
              </div>

              {/* Card 3: Konten Paket */}
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-800 mb-1">
                  Konten Paket
                </p>
                <div className="grid md:grid-cols-3 gap-3">
                  <div>
                    <label className="block mb-1 text-slate-700">
                      Bimbel (multiple)
                    </label>
                    <Controller
                      name="bimbel_ids"
                      control={control}
                      render={({ field }) => (
                        <Select
                          {...field}
                          isMulti
                          options={bimbelOptions}
                          classNamePrefix="rs"
                          placeholder="Pilih bimbel"
                          onChange={(opts) =>
                            field.onChange(opts.map((o) => o.value))
                          }
                          value={bimbelOptions.filter((o) =>
                            (field.value || []).includes(o.value)
                          )}
                        />
                      )}
                    />
                  </div>
                  <div>
                    <label className="block mb-1 text-slate-700">
                      Materi (multiple)
                    </label>
                    <Controller
                      name="materi_ids"
                      control={control}
                      render={({ field }) => (
                        <Select
                          {...field}
                          isMulti
                          options={materiOptions}
                          classNamePrefix="rs"
                          placeholder="Pilih materi"
                          onChange={(opts) =>
                            field.onChange(opts.map((o) => o.value))
                          }
                          value={materiOptions.filter((o) =>
                            (field.value || []).includes(o.value)
                          )}
                        />
                      )}
                    />
                  </div>
                  <div>
                    <label className="block mb-1 text-slate-700">
                      Tryout (multiple)
                    </label>
                    <Controller
                      name="tryout_ids"
                      control={control}
                      render={({ field }) => (
                        <Select
                          {...field}
                          isMulti
                          options={tryoutOptions}
                          classNamePrefix="rs"
                          placeholder="Pilih tryout"
                          onChange={(opts) =>
                            field.onChange(opts.map((o) => o.value))
                          }
                          value={tryoutOptions.filter((o) =>
                            (field.value || []).includes(o.value)
                          )}
                        />
                      )}
                    />
                  </div>
                </div>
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
                  {isSubmitting ? "Menyimpan..." : "Simpan Paket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteId}
        title="Hapus Paket"
        description="Yakin ingin menghapus paket ini beserta relasinya?"
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
};

export default PaketPage;

