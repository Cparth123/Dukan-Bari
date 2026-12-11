import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
} from 'react-native';
import { X, Check, Search } from 'lucide-react-native';
import { THEME, RADIUS } from '../theme/designSystem';

export const SELLER_BUSINESS_CATEGORIES = [
  'Grocery & Kirana',
  'Dairy, Milk & Bakery',
  'Pharmacy & Medical',
  'Fast Food & Snacks',
  'Panipuri & Chaat Lari',
  'Chai Kitli & Nasta Point',
  'Electronics & Mobile',
  'Hair Saloon & Grooming',
  'Pan Masala & Paan Parlour',
  'Mochi & Shoe Repair',
  'General Store',
  'CA & Tax Consultant',
  'Accountant & GST',
  'Advocate & Legal Services',
  'Doctor & Clinic',
  'Architect & Interior',
  'IT & Digital Studio',
  'Electrician & AC Repair',
  'Tutor & Coaching',
];

export const DAILY_TIME_SLOTS = [
  '05:00 AM',
  '05:30 AM',
  '06:00 AM',
  '06:30 AM',
  '07:00 AM',
  '07:30 AM',
  '08:00 AM',
  '08:30 AM',
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '01:00 PM',
  '01:30 PM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
  '04:30 PM',
  '05:00 PM',
  '05:30 PM',
  '06:00 PM',
  '06:30 PM',
  '07:00 PM',
  '07:30 PM',
  '08:00 PM',
  '08:30 PM',
  '09:00 PM',
  '09:30 PM',
  '10:00 PM',
  '10:30 PM',
  '11:00 PM',
  '11:30 PM',
  'Open 24 Hours',
];

interface SelectDropdownModalProps {
  visible: boolean;
  title: string;
  options: string[];
  selectedValue: string;
  searchable?: boolean;
  onSelect: (value: string) => void;
  onClose: () => void;
}

export default function SelectDropdownModal({
  visible,
  title,
  options,
  selectedValue,
  searchable = false,
  onSelect,
  onClose,
}: SelectDropdownModalProps) {
  const [query, setQuery] = useState('');

  const filtered = searchable && query.trim()
    ? options.filter((o) => o.toLowerCase().includes(query.trim().toLowerCase()))
    : options;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={styles.sheet} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={THEME.ink} />
            </TouchableOpacity>
          </View>

          {searchable && (
            <View style={styles.searchWrap}>
              <Search size={15} color={THEME.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Filter options..."
                placeholderTextColor="#94a3b8"
                value={query}
                onChangeText={setQuery}
              />
            </View>
          )}

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {filtered.map((opt) => {
              const isSelected = opt === selectedValue;
              return (
                <TouchableOpacity
                  key={opt}
                  style={[styles.optionRow, isSelected && styles.optionRowActive]}
                  onPress={() => {
                    onSelect(opt);
                    setQuery('');
                    onClose();
                  }}
                >
                  <Text style={[styles.optionText, isSelected && styles.optionTextActive]}>
                    {opt}
                  </Text>
                  {isSelected ? <Check size={16} color={THEME.crimson} /> : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '76%',
    backgroundColor: THEME.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.ink,
  },
  closeBtn: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: THEME.surfaceAlt,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    marginBottom: 4,
    backgroundColor: THEME.surfaceAlt,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 10,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: THEME.ink,
  },
  list: {
    marginTop: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 4,
  },
  optionRowActive: {
    backgroundColor: THEME.crimsonSoft,
    borderWidth: 1,
    borderColor: '#F3D2CE',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.inkSoft,
  },
  optionTextActive: {
    color: THEME.crimson,
    fontWeight: '800',
  },
});
