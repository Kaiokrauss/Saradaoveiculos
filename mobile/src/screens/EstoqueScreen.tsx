import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  Vehicle,
  VehicleFuel,
  VehicleStatus,
  VehicleTransmission,
  formatVehicleKm,
  formatVehiclePrice,
  parseVehicleKm,
  parseVehiclePrice,
  stripKmFormatting,
  stripPriceFormatting,
} from "../data/crm-data";
import { VehicleBadge } from "../components/StatusBadge";
import { colors } from "../theme/colors";

type Props = {
  vehicles: Vehicle[];
  onAddVehicle: (vehicle: Vehicle) => void;
  onUpdateVehicle: (vehicle: Vehicle) => void;
  onDeleteVehicle: (vehicleId: string) => void;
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
};

export function EstoqueScreen({ vehicles, onAddVehicle, onUpdateVehicle, onDeleteVehicle }: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof statusFilters)[number]>("Todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<VehicleFormState>(emptyForm);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (filter !== "Todos" && v.status !== filter) return false;
      if (!q) return true;
      return (
        v.model.toLowerCase().includes(q) ||
        String(v.year).includes(q) ||
        (v.color?.toLowerCase().includes(q) ?? false) ||
        (v.plate?.toLowerCase().includes(q) ?? false) ||
        (v.fuel?.toLowerCase().includes(q) ?? false) ||
        (v.transmission?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [vehicles, query, filter]);

  function openAddModal() {
    setEditingVehicle(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditModal(vehicle: Vehicle) {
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
    });
    setModalOpen(true);
  }

  function handleSave() {
    const model = form.model.trim();
    if (!model) {
      Alert.alert("Campo obrigatório", "Informe o modelo do veículo.");
      return;
    }

    const parsedYear = Number(form.year.replace(/\D/g, ""));
    const maxYear = new Date().getFullYear() + 2;
    if (!parsedYear || parsedYear < 1950 || parsedYear > maxYear) {
      Alert.alert("Ano inválido", `Informe um ano entre 1950 e ${maxYear}.`);
      return;
    }

    const parsedPrice = parseVehiclePrice(form.price);
    if (parsedPrice === null || parsedPrice <= 0) {
      Alert.alert("Preço inválido", "Informe um preço válido para o veículo.");
      return;
    }

    const parsedKm = parseVehicleKm(form.km);
    if (parsedKm === null || parsedKm < 0) {
      Alert.alert("Quilometragem inválida", "Informe a quilometragem (use 0 para zero km).");
      return;
    }

    const color = form.color.trim();
    const plate = form.plate.trim().toUpperCase();
    const notes = form.notes.trim();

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
    };

    if (editingVehicle) {
      onUpdateVehicle(vehicleData);
    } else {
      onAddVehicle(vehicleData);
    }

    setModalOpen(false);
    setEditingVehicle(null);
    setForm(emptyForm);
  }

  function confirmDelete(vehicle: Vehicle) {
    Alert.alert(
      "Excluir veículo",
      `Tem certeza que deseja excluir ${vehicle.model} (${vehicle.year}) do estoque?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: () => onDeleteVehicle(vehicle.id),
        },
      ],
    );
  }

  return (
    <View style={styles.container}>
      {/* Barra de Busca + Botão Novo Veículo */}
      <View style={styles.topBar}>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar modelo, ano, cor, placa..."
            placeholderTextColor={colors.mutedForeground}
            style={styles.searchInput}
          />
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
          <Feather name="plus" size={18} color="#ffffff" />
          <Text style={styles.addBtnText}>Novo</Text>
        </TouchableOpacity>
      </View>

      {/* Filtros horizontais */}
      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
          {statusFilters.map((f) => {
            const active = filter === f;
            return (
              <TouchableOpacity
                key={f}
                onPress={() => setFilter(f)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Nenhum veículo encontrado para esta busca.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.topRow}>
              <View style={styles.iconBox}>
                <Feather name="truck" size={20} color={colors.primaryDark} />
              </View>
              <VehicleBadge status={item.status} />
            </View>

            <Text style={styles.model}>{item.model}</Text>
            <Text style={styles.year}>
              Ano {item.year}
              {item.plate ? ` · Placa ${item.plate}` : ""}
            </Text>

            {(item.color || item.fuel || item.transmission) && (
              <View style={styles.metaChipsRow}>
                {item.color ? <Text style={styles.metaChip}>{item.color}</Text> : null}
                {item.fuel ? <Text style={styles.metaChip}>{item.fuel}</Text> : null}
                {item.transmission ? <Text style={styles.metaChip}>{item.transmission}</Text> : null}
              </View>
            )}

            {item.notes ? (
              <Text style={styles.notesText} numberOfLines={2}>
                {item.notes}
              </Text>
            ) : null}

            <View style={styles.bottomRow}>
              <View style={styles.kmRow}>
                <Feather name="activity" size={14} color={colors.mutedForeground} />
                <Text style={styles.kmText}>{item.km}</Text>
              </View>
              <Text style={styles.price}>{item.price}</Text>
            </View>

            <View style={styles.cardActions}>
              <TouchableOpacity style={styles.editBtn} onPress={() => openEditModal(item)}>
                <Feather name="edit-2" size={14} color={colors.foreground} />
                <Text style={styles.editBtnText}>Editar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => confirmDelete(item)}>
                <Feather name="trash-2" size={14} color={colors.dangerText} />
                <Text style={styles.deleteBtnText}>Excluir</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {/* Modal para Adicionar / Editar Veículo */}
      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingVehicle ? "Editar Veículo" : "Adicionar Novo Veículo"}
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              <Text style={styles.label}>Modelo *</Text>
              <TextInput
                style={styles.input}
                value={form.model}
                onChangeText={(v) => setForm({ ...form, model: v })}
                placeholder="Ex.: Toyota Corolla XEI"
              />

              <View style={styles.twoCol}>
                <View style={styles.col}>
                  <Text style={styles.label}>Ano *</Text>
                  <TextInput
                    style={styles.input}
                    value={form.year}
                    onChangeText={(v) => setForm({ ...form, year: v })}
                    placeholder="2023"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.col}>
                  <Text style={styles.label}>Preço (R$) *</Text>
                  <TextInput
                    style={styles.input}
                    value={form.price}
                    onChangeText={(v) => setForm({ ...form, price: v })}
                    placeholder="135.900"
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={styles.col}>
                  <Text style={styles.label}>Quilometragem (km) *</Text>
                  <TextInput
                    style={styles.input}
                    value={form.km}
                    onChangeText={(v) => setForm({ ...form, km: v })}
                    placeholder="38.400"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.col}>
                  <Text style={styles.label}>Cor</Text>
                  <TextInput
                    style={styles.input}
                    value={form.color}
                    onChangeText={(v) => setForm({ ...form, color: v })}
                    placeholder="Prata"
                  />
                </View>
              </View>

              <Text style={styles.label}>Placa</Text>
              <TextInput
                style={styles.input}
                value={form.plate}
                onChangeText={(v) => setForm({ ...form, plate: v.toUpperCase() })}
                placeholder="Ex.: ABC-1D23"
                autoCapitalize="characters"
              />

              <Text style={styles.label}>Status</Text>
              <View style={styles.selectorRow}>
                {statusOptions.map((s) => {
                  const active = form.status === s;
                  return (
                    <TouchableOpacity
                      key={s}
                      style={[styles.selectorChip, active && styles.selectorChipActive]}
                      onPress={() => setForm({ ...form, status: s })}
                    >
                      <Text style={[styles.selectorChipText, active && styles.selectorChipTextActive]}>{s}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Combustível</Text>
              <View style={styles.selectorRow}>
                {fuelOptions.map((fuel) => {
                  const active = form.fuel === fuel;
                  return (
                    <TouchableOpacity
                      key={fuel}
                      style={[styles.selectorChip, active && styles.selectorChipActive]}
                      onPress={() => setForm({ ...form, fuel })}
                    >
                      <Text style={[styles.selectorChipText, active && styles.selectorChipTextActive]}>{fuel}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Câmbio</Text>
              <View style={styles.selectorRow}>
                {transmissionOptions.map((t) => {
                  const active = form.transmission === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[styles.selectorChip, active && styles.selectorChipActive]}
                      onPress={() => setForm({ ...form, transmission: t })}
                    >
                      <Text style={[styles.selectorChipText, active && styles.selectorChipTextActive]}>{t}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Observações</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={form.notes}
                onChangeText={(v) => setForm({ ...form, notes: v })}
                placeholder="Único dono, revisões em dia, laudo cautelar..."
                multiline
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalOpen(false)}>
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>{editingVehicle ? "Salvar alterações" : "Adicionar"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: "row",
    padding: 16,
    paddingBottom: 10,
    gap: 10,
    backgroundColor: colors.card,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 14,
    color: colors.foreground,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
  },
  addBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 13,
  },
  filtersContainer: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filtersRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.mutedForeground,
  },
  filterChipTextActive: {
    color: "#ffffff",
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  model: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.foreground,
    marginTop: 12,
  },
  year: {
    fontSize: 13,
    color: colors.mutedForeground,
    marginTop: 2,
  },
  metaChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  metaChip: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.mutedForeground,
    backgroundColor: colors.muted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  notesText: {
    fontSize: 12,
    color: colors.mutedForeground,
    marginTop: 8,
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  kmRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  kmText: {
    fontSize: 13,
    color: colors.mutedForeground,
  },
  price: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.primary,
  },
  cardActions: {
    flexDirection: "row",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 12,
    paddingTop: 12,
  },
  editBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.foreground,
  },
  deleteBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerBg,
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.dangerText,
  },
  emptyBox: {
    padding: 32,
    alignItems: "center",
  },
  emptyText: {
    color: colors.mutedForeground,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.foreground,
  },
  modalForm: {
    marginBottom: 16,
  },
  twoCol: {
    flexDirection: "row",
    gap: 10,
  },
  col: {
    flex: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.foreground,
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.foreground,
    backgroundColor: colors.background,
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  selectorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  selectorChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  selectorChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  selectorChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.mutedForeground,
  },
  selectorChipTextActive: {
    color: "#ffffff",
  },
  modalFooter: {
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  cancelBtnText: {
    fontWeight: "600",
    color: colors.foreground,
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: "center",
  },
  saveBtnText: {
    fontWeight: "700",
    color: "#ffffff",
  },
});
