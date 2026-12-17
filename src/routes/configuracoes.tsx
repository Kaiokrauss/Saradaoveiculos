import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CUSTOMERS_STORAGE_KEY, INVENTORY_STORAGE_KEY } from "@/lib/crm-data";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações | Saradão Veículos" },
      { name: "description", content: "Dados da loja, equipe e preferências de notificação do CRM Saradão Veículos." },
      { property: "og:title", content: "Configurações | Saradão Veículos" },
      { property: "og:description", content: "Ajuste dados da loja e alertas do CRM da Saradão Veículos." },
    ],
  }),
  component: Configuracoes,
});

function Configuracoes() {
  const [storeName, setStoreName] = useState("Saradão Veículos");
  const [city, setCity] = useState("Presidente Prudente, SP");
  const [phone, setPhone] = useState("(18) 3222-0000");

  function handleSaveStore(e: React.FormEvent) {
    e.preventDefault();
    toast.success("Dados da loja salvos com sucesso.");
  }

  function handleResetDemoData() {
    try {
      window.localStorage.removeItem(INVENTORY_STORAGE_KEY);
      window.localStorage.removeItem(CUSTOMERS_STORAGE_KEY);
      toast.success("Dados de demonstração restaurados! Estoque e clientes voltaram ao estado inicial.");
    } catch {
      toast.error("Não foi possível limpar os dados locais.");
    }
  }

  return (
    <AppShell title="Configurações" subtitle="Dados da loja e preferências do CRM">
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={handleSaveStore} className="shadow-card space-y-4 rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-bold">Dados da loja</h2>
          <div className="grid gap-2">
            <Label htmlFor="loja">Nome</Label>
            <Input id="loja" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cidade">Cidade</Label>
            <Input id="cidade" value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="tel">Telefone comercial</Label>
            <Input id="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <Button type="submit" className="bg-gradient-brand hover:shadow-brand text-primary-foreground transition-all">
            Salvar alterações
          </Button>
        </form>

        <section className="shadow-card space-y-4 rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-bold">Notificações</h2>
          {[
            { label: "Novo lead recebido", desc: "Alerta imediato para a equipe comercial" },
            { label: "Test drive agendado", desc: "Lembrete 1 hora antes do horário" },
            { label: "Financiamento aprovado", desc: "Aviso quando o banco retornar" },
            { label: "Resumo diário por e-mail", desc: "Enviado às 19h para os gestores" },
          ].map((n) => (
            <div
              key={n.label}
              className="hover:border-primary/30 flex items-center justify-between rounded-lg border border-border p-4 transition-colors"
            >
              <div>
                <p className="text-sm font-semibold">{n.label}</p>
                <p className="text-sm text-muted-foreground">{n.desc}</p>
              </div>
              <Switch defaultChecked />
            </div>
          ))}
        </section>

        <section className="shadow-card flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center lg:col-span-2">
          <div>
            <h2 className="text-lg font-bold">Dados de demonstração</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Restaura o estoque de veículos e a lista de clientes para os dados iniciais de apresentação.
            </p>
          </div>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="shrink-0">
                <RotateCcw className="size-4" /> Restaurar dados de demonstração
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Restaurar dados iniciais?</AlertDialogTitle>
                <AlertDialogDescription>
                  Isso vai apagar as alterações feitas no estoque e nos clientes salvos neste navegador e restaurar os
                  dados originais de demonstração.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleResetDemoData}>Restaurar agora</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>
      </div>
    </AppShell>
  );
}
