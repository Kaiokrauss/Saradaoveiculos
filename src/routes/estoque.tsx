import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowUpDown,
  Car,
  Fuel,
  Gauge,
  ImagePlus,
  Palette,
  Pencil,
  Plus,
  Search,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  formatVehicleKm,
  formatVehiclePrice,
  INVENTORY_STORAGE_KEY,
  inventory as seedInventory,
  parseVehicleKm,
  parseVehiclePrice,
  stripKmFormatting,
  stripPriceFormatting,
  type Vehicle,
  type VehicleFuel,
  type VehicleStatus,
  type VehicleTransmission,
} from "@/lib/crm-data";

export const Route = createFileRoute("/estoque")({
  head: () => ({
    meta: [
      { title: "Estoque de Veículos | Saradão Veículos" },
      {
        name: "description",
        content: "Veículos disponíveis, reservados e vendidos no estoque da Saradão Veículos.",
      },
      { property: "og:title", content: "Estoque de Veículos | Saradão Veículos" },
      { property: "og:description", content: "Modelos, quilometragem, preços e disponibilidade do estoque." },
    ],
  }),
  component: Estoque,
});

const STORAGE_KEY = INVENTORY_STORAGE_KEY;

const statusClass: Record<VehicleStatus, string> = {
  Disponível: "bg-success/12 text-success border-success/25",
  Reservado: "bg-warning/15 text-warning-foreground border-warning/30",
  Vendido: "bg-muted text-muted-foreground border-border",
};

const statusOverlayClass: Record<VehicleStatus, string> = {
  Disponível: "bg-card/90 text-success border-success/30 backdrop-blur-sm",
  Reservado: "bg-card/90 text-warning-foreground border-warning/40 backdrop-blur-sm",
  Vendido: "bg-card/90 text-muted-foreground border-border backdrop-blur-sm",
};

type SortOption = "recent" | "price-asc" | "price-desc" | "km-asc" | "km-desc" | "year-desc" | "year-asc";

const sortLabels: Record<SortOption, string> = {
  recent: "Mais recentes",
  "price-asc": "Menor preço",
  "price-desc": "Maior preço",
  "km-asc": "Menor quilometragem",
  "km-desc": "Maior quilometragem",
  "year-desc": "Ano mais novo",
  "year-asc": "Ano mais antigo",
};

const statusFilters: (VehicleStatus | "Todos")[] = ["Todos", "Disponível", "Reservado", "Vendido"];
const statusOptions: VehicleStatus[] = ["Disponível", "Reservado", "Vendido"];
const fuelOptions: VehicleFuel[] = ["Flex", "Gasolina", "Diesel", "Híbrido", "Elétrico"];
const transmissionOptions: VehicleTransmission[] = ["Automático", "Manual", "CVT"];

type VehicleFormState = {
  model: string;
  year: string;
  price: string;
  km: string;
  status: VehicleStatus;
  color: string;
  fuel: VehicleFuel;
  transmission: VehicleTransmission;
  plate: string;
  notes: string;
  image: string;
};

const emptyForm: VehicleFormState = {
  model: "",
  year: String(new Date().getFullYear()),
  price: "",
  km: "",
  status: "Disponível",
  color: "",
  fuel: "Flex",
  transmission: "Automático",
  plate: "",
  notes: "",
  image: "",
};

function compressImageFile(file: File, maxWidth = 800, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo de imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagem inválido."));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function Estoque() {
  const [vehicles, setVehicles] = useState<Vehicle[]>(seedInventory);
  const [hydrated, setHydrated] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilters)[number]>("Todos");
  const [sortBy, setSortBy] = useState<SortOption>("recent");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<VehicleFormState>(emptyForm);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Vehicle[];
        if (Array.isArray(parsed)) {
          setVehicles(parsed);
        }
      }
    } catch {
      // Ignora erro de leitura do armazenamento local
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(vehicles));
    } catch {
      toast.error("Espaço de armazenamento local cheio. Tente usar fotos menores ou links de imagem.");
    }
  }, [vehicles, hydrated]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = vehicles.filter((v) => {
      if (statusFilter !== "Todos" && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.model.toLowerCase().includes(q) ||
        String(v.year).includes(q) ||
        (v.color?.toLowerCase().includes(q) ?? false) ||
        (v.plate?.toLowerCase().includes(q) ?? false) ||
        (v.fuel?.toLowerCase().includes(q) ?? false) ||
        (v.transmission?.toLowerCase().includes(q) ?? false) ||
        (v.notes?.toLowerCase().includes(q) ?? false)
      );
    });

    if (sortBy === "recent") return list;

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "price-asc":
          return (parseVehiclePrice(a.price) ?? 0) - (parseVehiclePrice(b.price) ?? 0);
        case "price-desc":
          return (parseVehiclePrice(b.price) ?? 0) - (parseVehiclePrice(a.price) ?? 0);
        case "km-asc":
          return (parseVehicleKm(a.km) ?? 0) - (parseVehicleKm(b.km) ?? 0);
        case "km-desc":
          return (parseVehicleKm(b.km) ?? 0) - (parseVehicleKm(a.km) ?? 0);
        case "year-desc":
          return b.year - a.year;
        case "year-asc":
          return a.year - b.year;
      }
    });
  }, [vehicles, query, statusFilter, sortBy]);

  const availableCount = useMemo(
    () => vehicles.filter((v) => v.status === "Disponível").length,
    [vehicles],
  );

  function openAddDialog() {
    setEditingVehicle(null);
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function openEditDialog(vehicle: Vehicle) {
    setEditingVehicle(vehicle);
    setForm({
      model: vehicle.model,
      year: String(vehicle.year),
      price: stripPriceFormatting(vehicle.price),
      km: stripKmFormatting(vehicle.km),
      status: vehicle.status,
      color: vehicle.color ?? "",
      fuel: vehicle.fuel ?? "Flex",
      transmission: vehicle.transmission ?? "Automático",
      plate: vehicle.plate ?? "",
      notes: vehicle.notes ?? "",
      image: vehicle.image ?? "",
    });
    setDialogOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Selecione um arquivo de imagem válido (JPG, PNG, WebP).");
      return;
    }
    setUploadingImage(true);
    try {
      const dataUrl = await compressImageFile(file);
      setForm((prev) => ({ ...prev, image: dataUrl }));
      toast.success("Foto carregada com sucesso.");
    } catch {
      toast.error("Não foi possível processar a imagem selecionada.");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();

    const model = form.model.trim();
    if (!model) {
      toast.error("Informe o modelo do veículo.");
      return;
    }

    const parsedYear = Number(form.year.replace(/\D/g, ""));
    const maxYear = new Date().getFullYear() + 2;
    if (!parsedYear || parsedYear < 1950 || parsedYear > maxYear) {
      toast.error(`Informe um ano válido (entre 1950 e ${maxYear}).`);
      return;
    }

    const parsedPrice = parseVehiclePrice(form.price);
    if (parsedPrice === null || parsedPrice <= 0) {
      toast.error("Informe um preço válido para o veículo.");
      return;
    }

    const parsedKm = parseVehicleKm(form.km);
    if (parsedKm === null || parsedKm < 0) {
      toast.error("Informe a quilometragem do veículo (use 0 para zero km).");
      return;
    }

    const color = form.color.trim();
    const plate = form.plate.trim().toUpperCase();
    const notes = form.notes.trim();
    const image = form.image.trim();

    const vehicleData: Vehicle = {
      id: editingVehicle ? editingVehicle.id : `v-${Date.now()}`,
      model,
      year: parsedYear,
      price: formatVehiclePrice(form.price),
      km: formatVehicleKm(form.km),
      status: form.status,
      fuel: form.fuel,
      transmission: form.transmission,
      ...(color ? { color } : {}),
      ...(plate ? { plate } : {}),
      ...(notes ? { notes } : {}),
      ...(image ? { image } : {}),
    };

    if (editingVehicle) {
      setVehicles((prev) => prev.map((v) => (v.id === editingVehicle.id ? vehicleData : v)));
      toast.success(`${vehicleData.model} atualizado com sucesso.`);
    } else {
      setVehicles((prev) => [vehicleData, ...prev]);
      toast.success(`${vehicleData.model} adicionado ao estoque.`);
    }

    setDialogOpen(false);
    setEditingVehicle(null);
    setForm(emptyForm);
  }

  function confirmDelete() {
    if (!vehicleToDelete) return;
    setVehicles((prev) => prev.filter((v) => v.id !== vehicleToDelete.id));
    toast.success(`${vehicleToDelete.model} removido do estoque.`);
    setVehicleToDelete(null);
  }

  return (
    <AppShell
      title="Estoque"
      subtitle={`${vehicles.length} ${vehicles.length === 1 ? "veículo" : "veículos"} no pátio · ${availableCount} ${availableCount === 1 ? "disponível" : "disponíveis"}`}
    >
      <div className="shadow-card mb-6 rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por modelo, ano, cor, placa ou combustível..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <ArrowUpDown className="hidden size-4 shrink-0 text-muted-foreground sm:block" />
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                <SelectTrigger className="w-full sm:w-48" aria-label="Ordenar veículos">
                  <SelectValue placeholder="Ordenar por" />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(sortLabels) as SortOption[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {sortLabels[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={openAddDialog}
              className="bg-gradient-brand hover:shadow-brand text-primary-foreground transition-all duration-200"
            >
              <Plus className="size-4" /> Adicionar Veículo
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 py-3">
          {statusFilters.map((f) => {
            const count = f === "Todos" ? vehicles.length : vehicles.filter((v) => v.status === f).length;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={
                  "rounded-full border px-3 py-1 text-xs font-semibold transition-colors duration-200 " +
                  (statusFilter === f
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground")
                }
              >
                {f} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((v) => (
            <article
              key={v.id}
              className="shadow-card group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30"
            >
              {v.image ? (
                <div className="relative h-44 w-full overflow-hidden bg-muted">
                  <img
                    src={v.image}
                    alt={`${v.model} ${v.year}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span
                    className={`absolute top-3 right-3 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusOverlayClass[v.status]}`}
                  >
                    {v.status}
                  </span>
                </div>
              ) : null}

              <div className="flex flex-1 flex-col p-5">
                {!v.image && (
                  <div className="flex items-start justify-between gap-2">
                    <div className="bg-accent text-accent-foreground group-hover:bg-gradient-brand flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors group-hover:text-primary-foreground">
                      <Car className="size-5" />
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusClass[v.status]}`}
                    >
                      {v.status}
                    </span>
                  </div>
                )}

                <h2 className={`${v.image ? "" : "mt-4 "}text-lg font-bold`}>{v.model}</h2>
                <p className="text-sm text-muted-foreground">
                  Ano {v.year}
                  {v.plate ? ` · Placa ${v.plate}` : ""}
                </p>

                {(v.color || v.fuel || v.transmission) && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {v.color && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        <Palette className="size-3" /> {v.color}
                      </span>
                    )}
                    {v.fuel && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        <Fuel className="size-3" /> {v.fuel}
                      </span>
                    )}
                    {v.transmission && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        <Settings2 className="size-3" /> {v.transmission}
                      </span>
                    )}
                  </div>
                )}

                {v.notes && <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{v.notes}</p>}

                <div className="mt-auto pt-4">
                  <div className="flex items-center justify-between border-t border-border pt-4">
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Gauge className="size-4" /> {v.km}
                    </span>
                    <span className="text-primary font-display text-lg font-bold">{v.price}</span>
                  </div>

                  <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(v)}
                      className="hover:border-primary/40 hover:text-primary flex-1"
                    >
                      <Pencil className="size-3.5" /> Editar
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setVehicleToDelete(v)}
                      className="hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive flex-1"
                    >
                      <Trash2 className="size-3.5" /> Excluir
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="shadow-card flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-14 text-center">
          <div className="bg-accent text-accent-foreground flex size-12 items-center justify-center rounded-xl">
            <Car className="size-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold">Nenhum veículo encontrado</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {vehicles.length === 0
              ? "Seu estoque está vazio. Cadastre o primeiro veículo para começar."
              : "Nenhum carro corresponde aos filtros aplicados."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {(query || statusFilter !== "Todos") && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("Todos");
                }}
              >
                Limpar filtros
              </Button>
            )}
            <Button type="button" onClick={openAddDialog} className="bg-gradient-brand text-primary-foreground">
              <Plus className="size-4" /> Adicionar Veículo
            </Button>
          </div>
        </div>
      )}

      {/* Modal de Adicionar / Editar Veículo */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingVehicle(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingVehicle ? "Editar Veículo" : "Adicionar Novo Veículo"}</DialogTitle>
            <DialogDescription>
              {editingVehicle
                ? "Atualize foto, preço, quilometragem, status ou demais informações do veículo."
                : "Preencha os dados do carro para adicioná-lo ao estoque."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="grid gap-4 py-2">
            {/* Upload / URL da Foto */}
            <div className="grid gap-2">
              <Label>Foto do veículo</Label>
              {form.image ? (
                <div className="relative overflow-hidden rounded-lg border border-border bg-muted">
                  <img src={form.image} alt="Prévia do veículo" className="h-40 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, image: "" }))}
                    className="bg-background/90 hover:bg-destructive hover:text-destructive-foreground absolute top-2 right-2 flex size-7 items-center justify-center rounded-full border border-border shadow-sm transition-colors"
                    aria-label="Remover foto"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : null}

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="shrink-0"
                >
                  <ImagePlus className="size-4" />
                  {uploadingImage ? "Processando..." : form.image ? "Trocar foto" : "Enviar foto"}
                </Button>
                <Input
                  value={form.image.startsWith("data:") ? "" : form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="Ou cole o link (URL) da foto..."
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="vehicle-model">Modelo *</Label>
              <Input
                id="vehicle-model"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="Ex.: Toyota Corolla XEI"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="vehicle-year">Ano *</Label>
                <Input
                  id="vehicle-year"
                  type="number"
                  min={1950}
                  max={new Date().getFullYear() + 2}
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                  placeholder="2023"
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="vehicle-status">Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(value) => setForm({ ...form, status: value as VehicleStatus })}
                >
                  <SelectTrigger id="vehicle-status">
                    <SelectValue placeholder="Selecione o status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="vehicle-price">Preço (R$) *</Label>
                <Input
                  id="vehicle-price"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="Ex.: 135.900"
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="vehicle-km">Quilometragem (km) *</Label>
                <Input
                  id="vehicle-km"
                  value={form.km}
                  onChange={(e) => setForm({ ...form, km: e.target.value })}
                  placeholder="Ex.: 38.400"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="vehicle-color">Cor</Label>
                <Input
                  id="vehicle-color"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  placeholder="Ex.: Prata, Branco Pérola"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="vehicle-plate">Placa</Label>
                <Input
                  id="vehicle-plate"
                  value={form.plate}
                  onChange={(e) => setForm({ ...form, plate: e.target.value.toUpperCase() })}
                  placeholder="Ex.: ABC-1D23"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="vehicle-fuel">Combustível</Label>
                <Select
                  value={form.fuel}
                  onValueChange={(value) => setForm({ ...form, fuel: value as VehicleFuel })}
                >
                  <SelectTrigger id="vehicle-fuel">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {fuelOptions.map((fuel) => (
                      <SelectItem key={fuel} value={fuel}>
                        {fuel}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="vehicle-transmission">Câmbio</Label>
                <Select
                  value={form.transmission}
                  onValueChange={(value) => setForm({ ...form, transmission: value as VehicleTransmission })}
                >
                  <SelectTrigger id="vehicle-transmission">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {transmissionOptions.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="vehicle-notes">Observações</Label>
              <Textarea
                id="vehicle-notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Ex.: Único dono, revisões em concessionária, laudo aprovado..."
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-gradient-brand text-primary-foreground">
                {editingVehicle ? "Salvar alterações" : "Adicionar veículo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmação de Exclusão */}
      <AlertDialog open={Boolean(vehicleToDelete)} onOpenChange={(open) => !open && setVehicleToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir veículo do estoque?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir{" "}
              <span className="font-semibold text-foreground">
                {vehicleToDelete?.model} ({vehicleToDelete?.year})
              </span>
              ? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir veículo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
