import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, Plus, Eye, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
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
  CUSTOMERS_STORAGE_KEY,
  customers as seed,
  formatVehiclePrice,
  parseVehiclePrice,
  stripPriceFormatting,
  type Customer,
  type CustomerStatus,
  type FinancingStatus,
} from "@/lib/crm-data";

export const Route = createFileRoute("/clientes/")({
  head: () => ({
    meta: [
      { title: "Gestão de Clientes | Saradão Veículos" },
      {
        name: "description",
        content: "Cadastro e acompanhamento de clientes, veículos de interesse e status de negociação.",
      },
      { property: "og:title", content: "Gestão de Clientes | Saradão Veículos" },
      { property: "og:description", content: "Leads, negociações e propostas dos clientes da Saradão Veículos." },
    ],
  }),
  component: Clientes,
});

const filters: (CustomerStatus | "Todos")[] = ["Todos", "Lead", "Em Negociação", "Proposta Enviada", "Vendido"];
const statusOptions: CustomerStatus[] = ["Lead", "Em Negociação", "Proposta Enviada", "Vendido"];
const financingOptions: FinancingStatus[] = ["Não iniciado", "Em análise", "Aprovado", "Recusado"];

type CustomerFormState = {
  name: string;
  phone: string;
  email: string;
  city: string;
  interest: string;
  budget: string;
  status: CustomerStatus;
  financing: FinancingStatus;
  notes: string;
};

const emptyForm: CustomerFormState = {
  name: "",
  phone: "",
  email: "",
  city: "Presidente Prudente, SP",
  interest: "",
  budget: "",
  status: "Lead",
  financing: "Não iniciado",
  notes: "",
};

function Clientes() {
  const [list, setList] = useState<Customer[]>(seed);
  const [hydrated, setHydrated] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("Todos");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerFormState>(emptyForm);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CUSTOMERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Customer[];
        if (Array.isArray(parsed)) {
          setList(parsed);
        }
      }
    } catch {
      // Ignora erro de leitura local
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignora erro de escrita local
    }
  }, [list, hydrated]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter(
      (c) =>
        (filter === "Todos" || c.status === filter) &&
        (!q ||
          c.name.toLowerCase().includes(q) ||
          c.interest.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)),
    );
  }, [list, query, filter]);

  function openAddDialog() {
    setEditingCustomer(null);
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function openEditDialog(customer: Customer) {
    setEditingCustomer(customer);
    setForm({
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      city: customer.city,
      interest: customer.interest === "A definir" ? "" : customer.interest,
      budget: customer.budget === "—" ? "" : stripPriceFormatting(customer.budget),
      status: customer.status,
      financing: customer.financing,
      notes: customer.notes,
    });
    setDialogOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("Informe pelo menos nome e telefone.");
      return;
    }

    const rawBudget = form.budget.trim();
    const formattedBudget = rawBudget
      ? parseVehiclePrice(rawBudget) !== null
        ? formatVehiclePrice(rawBudget)
        : rawBudget
      : "—";

    if (editingCustomer) {
      const updated: Customer = {
        ...editingCustomer,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        city: form.city.trim() || "Presidente Prudente, SP",
        interest: form.interest.trim() || "A definir",
        budget: formattedBudget,
        status: form.status,
        financing: form.financing,
        notes: form.notes.trim(),
      };
      setList((prev) => prev.map((c) => (c.id === editingCustomer.id ? updated : c)));
      toast.success(`${updated.name} atualizado com sucesso.`);
    } else {
      const novo: Customer = {
        id: String(Date.now()),
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        city: form.city.trim() || "Presidente Prudente, SP",
        interest: form.interest.trim() || "A definir",
        status: form.status,
        financing: form.financing,
        budget: formattedBudget,
        lastContact: "Agora",
        notes: form.notes.trim(),
        interactions: [
          {
            id: `n-${Date.now()}`,
            kind: "WhatsApp",
            date: "Agora",
            note: form.notes.trim() || "Cliente cadastrado no CRM.",
          },
        ],
      };
      setList((prev) => [novo, ...prev]);
      toast.success(`${novo.name} adicionado ao CRM.`);
    }

    setForm(emptyForm);
    setEditingCustomer(null);
    setDialogOpen(false);
  }

  function confirmDelete() {
    if (!customerToDelete) return;
    setList((prev) => prev.filter((c) => c.id !== customerToDelete.id));
    toast.success(`${customerToDelete.name} removido da lista de clientes.`);
    setCustomerToDelete(null);
  }

  return (
    <AppShell title="Gestão de Clientes" subtitle={`${list.length} clientes cadastrados`}>
      <div className="shadow-card rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, cidade, telefone ou veículo de interesse..."
              className="pl-9"
            />
          </div>

          <Button
            onClick={openAddDialog}
            className="bg-gradient-brand hover:shadow-brand text-primary-foreground transition-all duration-200"
          >
            <Plus className="size-4" /> Adicionar Novo Cliente
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-border px-4 py-3">
          {filters.map((f) => {
            const count = f === "Todos" ? list.length : list.filter((c) => c.status === f).length;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={
                  "rounded-full border px-3 py-1 text-xs font-semibold transition-colors duration-200 " +
                  (filter === f
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground")
                }
              >
                {f} ({count})
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 text-left text-xs tracking-wide text-muted-foreground uppercase">
                <th className="px-5 py-3 font-semibold">Cliente</th>
                <th className="px-5 py-3 font-semibold">Telefone / WhatsApp</th>
                <th className="px-5 py-3 font-semibold">Veículo de Interesse</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-5 py-4">
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.city}</p>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">{c.phone}</td>
                  <td className="px-5 py-4">
                    <p>{c.interest}</p>
                    {c.budget && c.budget !== "—" && (
                      <p className="text-xs text-muted-foreground">Orçamento: {c.budget}</p>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <a
                        href={`https://wa.me/55${c.phone.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:border-primary/40 hover:text-primary rounded-md border border-border p-2 transition-colors"
                        aria-label={`Enviar WhatsApp para ${c.name}`}
                        title="WhatsApp"
                      >
                        <MessageCircle className="size-4" />
                      </a>
                      <Link
                        to="/clientes/$id"
                        params={{ id: c.id }}
                        className="hover:border-primary/40 hover:text-primary rounded-md border border-border p-2 transition-colors"
                        aria-label={`Ver detalhes de ${c.name}`}
                        title="Ver detalhes"
                      >
                        <Eye className="size-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEditDialog(c)}
                        className="hover:border-primary/40 hover:text-primary rounded-md border border-border p-2 transition-colors"
                        aria-label={`Editar ${c.name}`}
                        title="Editar"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomerToDelete(c)}
                        className="hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive rounded-md border border-border p-2 transition-colors"
                        aria-label={`Excluir ${c.name}`}
                        title="Excluir"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-muted-foreground">
                    Nenhum cliente encontrado para esta busca.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Adicionar / Editar Cliente */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingCustomer(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingCustomer ? "Editar Cliente" : "Adicionar Novo Cliente"}</DialogTitle>
            <DialogDescription>
              {editingCustomer
                ? "Atualize os dados, status da negociação ou veículo de interesse do cliente."
                : "Cadastre o lead e acompanhe a negociação pelo CRM."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="customer-name">Nome *</Label>
              <Input
                id="customer-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex.: João Batista"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="customer-phone">Telefone / WhatsApp *</Label>
                <Input
                  id="customer-phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="(18) 99999-0000"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="customer-email">E-mail</Label>
                <Input
                  id="customer-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="cliente@email.com"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="customer-city">Cidade</Label>
                <Input
                  id="customer-city"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Presidente Prudente, SP"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="customer-budget">Orçamento (R$)</Label>
                <Input
                  id="customer-budget"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  placeholder="Ex.: 135.000"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="customer-interest">Veículo de interesse</Label>
              <Input
                id="customer-interest"
                value={form.interest}
                onChange={(e) => setForm({ ...form, interest: e.target.value })}
                placeholder="Ex.: Toyota Corolla 2022"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="customer-status">Status da negociação</Label>
                <Select
                  value={form.status}
                  onValueChange={(value) => setForm({ ...form, status: value as CustomerStatus })}
                >
                  <SelectTrigger id="customer-status">
                    <SelectValue />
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
              <div className="grid gap-2">
                <Label htmlFor="customer-financing">Financiamento</Label>
                <Select
                  value={form.financing}
                  onValueChange={(value) => setForm({ ...form, financing: value as FinancingStatus })}
                >
                  <SelectTrigger id="customer-financing">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {financingOptions.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="customer-notes">Observações</Label>
              <Textarea
                id="customer-notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Preferências, forma de pagamento, melhor horário de contato..."
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-gradient-brand text-primary-foreground">
                {editingCustomer ? "Salvar alterações" : "Salvar cliente"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmação de Exclusão */}
      <AlertDialog open={Boolean(customerToDelete)} onOpenChange={(open) => !open && setCustomerToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir{" "}
              <span className="font-semibold text-foreground">{customerToDelete?.name}</span> da lista de clientes?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir cliente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
