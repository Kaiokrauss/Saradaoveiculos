export const INVENTORY_STORAGE_KEY = "saradao:inventory:v1";
export const CUSTOMERS_STORAGE_KEY = "saradao:customers:v1";

export type CustomerStatus = "Lead" | "Em Negociação" | "Proposta Enviada" | "Vendido";
export type FinancingStatus = "Não iniciado" | "Em análise" | "Aprovado" | "Recusado";
export type VehicleStatus = "Disponível" | "Reservado" | "Vendido";
export type VehicleFuel = "Flex" | "Gasolina" | "Diesel" | "Híbrido" | "Elétrico";
export type VehicleTransmission = "Automático" | "Manual" | "CVT";

export type Vehicle = {
  id: string;
  model: string;
  year: number;
  km: string;
  price: string;
  status: VehicleStatus;
  color?: string;
  fuel?: VehicleFuel;
  transmission?: VehicleTransmission;
  plate?: string;
  notes?: string;
  image?: string;
};

export type Interaction = {
  id: string;
  kind: "Ligação" | "WhatsApp" | "E-mail" | "Visita" | "Test Drive";
  date: string;
  note: string;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  interest: string;
  status: CustomerStatus;
  financing: FinancingStatus;
  budget: string;
  lastContact: string;
  notes: string;
  interactions: Interaction[];
};

export const customers: Customer[] = [
  {
    id: "1",
    name: "Ricardo Almeida",
    phone: "(18) 99812-4477",
    email: "ricardo.almeida@email.com",
    city: "Presidente Prudente, SP",
    interest: "Toyota Corolla 2022",
    status: "Em Negociação",
    financing: "Em análise",
    budget: "R$ 135.000",
    lastContact: "Hoje, 09:20",
    notes: "Quer avaliar o Onix 2019 dele na troca.",
    interactions: [
      { id: "a1", kind: "WhatsApp", date: "Hoje, 09:20", note: "Enviada simulação de financiamento em 48x." },
      { id: "a2", kind: "Test Drive", date: "Ontem, 16:00", note: "Test drive do Corolla XEI, gostou do acabamento." },
      { id: "a3", kind: "Ligação", date: "10/09, 11:05", note: "Primeiro contato pelo anúncio do site." },
    ],
  },
  {
    id: "2",
    name: "Fernanda Souza",
    phone: "(18) 99730-2211",
    email: "fer.souza@email.com",
    city: "Álvares Machado, SP",
    interest: "Jeep Compass 2021",
    status: "Proposta Enviada",
    financing: "Aprovado",
    budget: "R$ 158.000",
    lastContact: "Hoje, 08:40",
    notes: "Aprovada no banco, aguardando definição de entrada.",
    interactions: [
      { id: "b1", kind: "E-mail", date: "Hoje, 08:40", note: "Proposta formal enviada com entrada de R$ 40 mil." },
      { id: "b2", kind: "Visita", date: "09/09, 14:30", note: "Visitou a loja com o marido." },
    ],
  },
  {
    id: "3",
    name: "Marcos Vinícius Lima",
    phone: "(18) 99145-8890",
    email: "marcos.lima@email.com",
    city: "Presidente Prudente, SP",
    interest: "Fiat Toro Volcano 2023",
    status: "Lead",
    financing: "Não iniciado",
    budget: "R$ 175.000",
    lastContact: "Ontem, 18:10",
    notes: "Chegou por indicação, prefere contato à noite.",
    interactions: [
      { id: "c1", kind: "WhatsApp", date: "Ontem, 18:10", note: "Pediu fotos do interior e histórico de revisões." },
    ],
  },
  {
    id: "4",
    name: "Juliana Prado",
    phone: "(18) 99604-7712",
    email: "juliana.prado@email.com",
    city: "Martinópolis, SP",
    interest: "Honda HR-V EXL 2022",
    status: "Vendido",
    financing: "Aprovado",
    budget: "R$ 149.900",
    lastContact: "08/09, 15:00",
    notes: "Entrega realizada, indicar para pós-venda em 30 dias.",
    interactions: [
      { id: "d1", kind: "Visita", date: "08/09, 15:00", note: "Assinatura do contrato e entrega do veículo." },
      { id: "d2", kind: "Ligação", date: "05/09, 10:15", note: "Confirmação de documentação do financiamento." },
    ],
  },
  {
    id: "5",
    name: "Alexandre Bueno",
    phone: "(18) 99388-1204",
    email: "alexandre.bueno@email.com",
    city: "Regente Feijó, SP",
    interest: "VW T-Cross Highline 2023",
    status: "Em Negociação",
    financing: "Em análise",
    budget: "R$ 142.000",
    lastContact: "Ontem, 11:45",
    notes: "Negociando desconto de R$ 4 mil à vista.",
    interactions: [
      { id: "e1", kind: "Ligação", date: "Ontem, 11:45", note: "Pediu prazo até sexta para decidir." },
    ],
  },
  {
    id: "6",
    name: "Patrícia Nogueira",
    phone: "(18) 99271-6633",
    email: "patricia.n@email.com",
    city: "Presidente Prudente, SP",
    interest: "Hyundai Creta 2021",
    status: "Lead",
    financing: "Não iniciado",
    budget: "R$ 118.000",
    lastContact: "07/09, 09:30",
    notes: "Primeiro carro da filha, foco em segurança.",
    interactions: [
      { id: "f1", kind: "WhatsApp", date: "07/09, 09:30", note: "Perguntou sobre garantia estendida." },
    ],
  },
  {
    id: "7",
    name: "Diego Ferraz",
    phone: "(18) 99012-4501",
    email: "diego.ferraz@email.com",
    city: "Pirapozinho, SP",
    interest: "Ranger XLS 2020",
    status: "Proposta Enviada",
    financing: "Recusado",
    budget: "R$ 189.000",
    lastContact: "06/09, 17:20",
    notes: "Crédito recusado no banco principal, tentar outra financeira.",
    interactions: [
      { id: "g1", kind: "E-mail", date: "06/09, 17:20", note: "Reenvio de proposta com entrada maior." },
    ],
  },
];

export const inventory: Vehicle[] = [
  {
    id: "v1",
    model: "Toyota Corolla XEI",
    year: 2022,
    km: "38.400 km",
    price: "R$ 135.900",
    status: "Disponível",
    color: "Prata",
    fuel: "Flex",
    transmission: "CVT",
    plate: "FGH-4A21",
    notes: "Único dono, revisões em concessionária.",
  },
  {
    id: "v2",
    model: "Jeep Compass Longitude",
    year: 2021,
    km: "52.100 km",
    price: "R$ 158.500",
    status: "Reservado",
    color: "Branco Pérola",
    fuel: "Flex",
    transmission: "Automático",
    plate: "EJK-8B10",
    notes: "Reservado mediante sinal de entrada.",
  },
  {
    id: "v3",
    model: "Fiat Toro Volcano",
    year: 2023,
    km: "14.900 km",
    price: "R$ 175.000",
    status: "Disponível",
    color: "Cinza Granito",
    fuel: "Diesel",
    transmission: "Automático",
    plate: "GTR-2C98",
    notes: "4x4, capota marítima e pneus novos.",
  },
  {
    id: "v4",
    model: "Honda HR-V EXL",
    year: 2022,
    km: "41.700 km",
    price: "R$ 149.900",
    status: "Vendido",
    color: "Preto Cristal",
    fuel: "Flex",
    transmission: "CVT",
    plate: "FBC-9D44",
    notes: "Entregue para Juliana Prado.",
  },
  {
    id: "v5",
    model: "VW T-Cross Highline",
    year: 2023,
    km: "22.300 km",
    price: "R$ 142.000",
    status: "Disponível",
    color: "Azul Norway",
    fuel: "Flex",
    transmission: "Automático",
    plate: "GHM-5E72",
    notes: "Teto solar panorâmico e painel digital.",
  },
  {
    id: "v6",
    model: "Ford Ranger XLS",
    year: 2020,
    km: "78.600 km",
    price: "R$ 189.000",
    status: "Disponível",
    color: "Prata Geada",
    fuel: "Diesel",
    transmission: "Automático",
    plate: "DXY-7F33",
    notes: "Laudo cautelar aprovado 100%.",
  },
];

export function parseVehiclePrice(raw: string): number | null {
  const cleaned = raw.replace(/R\$/gi, "").trim();
  if (!cleaned) return null;
  if (cleaned.includes(",")) {
    const [intPart = "", decPart = ""] = cleaned.split(",");
    const intDigits = intPart.replace(/\D/g, "");
    const decDigits = decPart.replace(/\D/g, "").slice(0, 2);
    if (!intDigits && !decDigits) return null;
    const value = Number(`${intDigits || "0"}.${decDigits.padEnd(2, "0")}`);
    return Number.isFinite(value) ? value : null;
  }
  const digits = cleaned.replace(/\D/g, "");
  if (!digits) return null;
  const value = Number(digits);
  return Number.isFinite(value) ? value : null;
}

export function formatVehiclePrice(raw: string): string {
  const value = parseVehiclePrice(raw);
  if (value === null) return raw.trim();
  const hasCents = Math.round(value * 100) % 100 !== 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  })
    .format(value)
    .replace(/\u00a0/g, " ");
}

export function stripPriceFormatting(price: string): string {
  return price.replace(/^R\$\s*/i, "").trim();
}

export function parseVehicleKm(raw: string): number | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  const value = Number(digits);
  return Number.isFinite(value) ? value : null;
}

export function formatVehicleKm(raw: string): string {
  const value = parseVehicleKm(raw);
  if (value === null) return "0 km";
  return `${value.toLocaleString("pt-BR")} km`;
}

export function stripKmFormatting(km: string): string {
  return km.replace(/\s*km$/i, "").trim();
}

export const metrics = [
  { label: "Total de Clientes", value: "248", delta: "+12 esta semana" },
  { label: "Negociações Ativas", value: "37", delta: "+5 vs. semana passada" },
  { label: "Test Drives Agendados", value: "9", delta: "3 para hoje" },
  { label: "Vendas no Mês", value: "R$ 1,42 mi", delta: "18 veículos entregues" },
];
