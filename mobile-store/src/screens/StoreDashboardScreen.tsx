import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  TextInput,
  Modal,
  Alert,
  Linking,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  Store,
  MapPin,
  MessageCircle,
  Radio,
  Sparkles,
  ShoppingBag,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Send,
  Zap,
  Phone,
  X,
  Share2,
} from 'lucide-react-native';
import { sendStoreChatMessage } from '../lib/socket';
import { supabase } from '../lib/supabase';

interface EnquiryItem {
  id: string;
  customer: string;
  item: string;
  desc: string;
  distance: string;
  quotedPrice?: string;
  replied: boolean;
  timeAgo: string;
}

interface CatalogItem {
  id: string;
  name: string;
  price: number;
  mrp?: number;
  unit?: string;
  type: 'product' | 'service';
  inStock: boolean;
}

export default function StoreDashboardScreen() {
  const { store, signOut, toggleLiveStatus, updateCoordinates } = useAuth();
  const [activeTab, setActiveTab] = useState<'desk' | 'enquiries' | 'catalog' | 'chats'>('desk');

  // Enquiries Radar State
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([
    {
      id: 'enq-1',
      customer: 'Priya Verma',
      item: 'Fortune Sunflower Oil 5L Can',
      desc: 'Need 1 can urgent home delivery or counter pickup.',
      distance: '0.4 km',
      replied: false,
      timeAgo: '2m ago',
    },
    {
      id: 'enq-2',
      customer: 'Anand Mishra',
      item: 'Aashirvaad Atta 10kg Bag',
      desc: 'Looking for 10kg whole wheat bag. Is it available right now?',
      distance: '0.8 km',
      quotedPrice: '₹420',
      replied: true,
      timeAgo: '15m ago',
    },
    {
      id: 'enq-3',
      customer: 'Vikram Singh',
      item: 'Property Title Verification & Notary',
      desc: 'Need legal title search for 2BHK flat registry.',
      distance: '1.2 km',
      replied: false,
      timeAgo: '24m ago',
    },
  ]);
  const [quoteInputs, setQuoteInputs] = useState<{ [id: string]: string }>({});

  // Flash Deal State
  const [dealTitle, setDealTitle] = useState('');
  const [dealDiscount, setDealDiscount] = useState('FLAT 20% OFF');

  // Catalog State
  const [catalog, setCatalog] = useState<CatalogItem[]>([
    { id: 'cat-1', name: 'Fortune Sunflower Oil 1L', price: 145, mrp: 170, unit: '1L', type: 'product', inStock: true },
    { id: 'cat-2', name: 'Aashirvaad Shudh Chakki Atta', price: 230, mrp: 260, unit: '5kg', type: 'product', inStock: true },
    { id: 'cat-3', name: 'Amul Salted Butter 100g', price: 58, mrp: 60, unit: '100g', type: 'product', inStock: true },
    { id: 'cat-4', name: 'Tata Tea Gold 500g', price: 280, mrp: 310, unit: '500g', type: 'product', inStock: false },
  ]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatPrice, setNewCatPrice] = useState('');
  const [newCatUnit, setNewCatUnit] = useState('1 pc');
  const [newCatType, setNewCatType] = useState<'product' | 'service'>('product');
  const [showAddModal, setShowAddModal] = useState(false);

  // Active Chat State
  const [activeChatCustomer, setActiveChatCustomer] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'store'; text: string; time: string }>>([
    { sender: 'user', text: 'Hi, is Fortune Sunflower Oil 5L can in stock?', time: '2m ago' },
  ]);
  const [chatInput, setChatInput] = useState('');

  const isLive = store?.isLiveOpen ?? true;

  const handleSendQuote = (id: string, customer: string) => {
    const price = quoteInputs[id] || '250';
    setEnquiries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, replied: true, quotedPrice: `₹${price}` } : e))
    );
    Alert.alert(
      '✅ Quote Dispatched via Radar!',
      `Sent price quote of ₹${price} to ${customer}. Customer has received a push alert with 1-tap accept.`
    );
  };

  const handleBroadcastDeal = () => {
    if (!dealTitle.trim()) {
      Alert.alert('Required', 'Please enter a deal title (e.g. Fresh Mangoes or Samosas)');
      return;
    }
    Alert.alert(
      '⚡ Flash Deal Broadcasted!',
      `Push alert "${dealDiscount}: ${dealTitle}" beamed to all customer apps on radar within 3.0 km!`
    );
    setDealTitle('');
  };

  // Fetch live products from Supabase for this store
  React.useEffect(() => {
    if (store?.id && store.id.length > 20) {
      supabase
        .from('products')
        .select('*')
        .eq('store_id', store.id)
        .order('created_at', { ascending: false })
        .then(({ data }) => {
          if (data && data.length > 0) {
            setCatalog(
              data.map((p: any) => ({
                id: p.id,
                name: p.name,
                price: Number(p.price) || 0,
                mrp: p.discount_price ? Number(p.price) + Number(p.discount_price) : undefined,
                unit: '1 pc',
                type: 'product',
                inStock: p.is_in_stock ?? true,
              }))
            );
          }
        });
    }
  }, [store?.id]);

  const handleAddCatalogItem = () => {
    if (!newCatName.trim() || !newCatPrice.trim()) {
      Alert.alert('Required', 'Please enter item title and price');
      return;
    }
    const priceNum = parseFloat(newCatPrice) || 0;
    const newItem: CatalogItem = {
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      price: priceNum,
      unit: newCatUnit.trim(),
      type: newCatType,
      inStock: true,
    };
    setCatalog((prev) => [newItem, ...prev]);

    if (store?.id && store.id.length > 20) {
      supabase.from('products').insert({
        store_id: store.id,
        name: newCatName.trim(),
        price: priceNum,
        is_in_stock: true,
      }).then();
    }

    setNewCatName('');
    setNewCatPrice('');
    setShowAddModal(false);
  };

  const handleSendMessage = () => {
    if (!chatInput.trim() || !activeChatCustomer) return;
    const msg = chatInput.trim();
    setChatMessages((prev) => [...prev, { sender: 'store', text: msg, time: 'Just now' }]);
    setChatInput('');

    sendStoreChatMessage({
      conversationId: `conv-store-cust-1`,
      content: msg,
      messageType: 'text',
    });
  };

  const handleSendOfferInChat = (amount: string) => {
    const offerMsg = `Official Store Offer: Item ready for ₹${amount}. You can pick up in 10 minutes!`;
    setChatMessages((prev) => [...prev, { sender: 'store', text: offerMsg, time: 'Just now' }]);
    sendStoreChatMessage({
      conversationId: `conv-store-cust-1`,
      content: offerMsg,
      messageType: 'price_quote',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 1. Dukandar Top Bar */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.storeBranding}>
            <View style={styles.storeIconBadge}>
              <Store size={20} color="#fb641b" />
            </View>
            <View>
              <Text style={styles.storeName} numberOfLines={1}>
                {store?.storeName || 'Gupta Kirana & General Store'}
              </Text>
              <Text style={styles.categoryBadge}>
                {store?.category || 'Grocery & Kirana'} • Partner Desk
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.exitBtn} onPress={signOut}>
            <Text style={styles.exitText}>Exit</Text>
          </TouchableOpacity>
        </View>

        {/* 1-Tap Live Status Toggle Card */}
        <TouchableOpacity
          style={[styles.liveStatusCard, isLive ? styles.liveOpenCard : styles.liveClosedCard]}
          onPress={toggleLiveStatus}
        >
          <View style={styles.liveStatusLeft}>
            <View style={[styles.statusDot, isLive ? styles.dotOpen : styles.dotClosed]} />
            <View>
              <Text style={styles.liveStatusTitle}>
                {isLive ? '🟢 YOU ARE LIVE OPEN TO CUSTOMERS' : '🔴 YOU ARE CURRENTLY OFFLINE'}
              </Text>
              <Text style={styles.liveStatusSub}>
                {isLive
                  ? 'Active on radar scanner. Nearby shoppers can order & chat.'
                  : 'Tap here to go live and receive customer enquiries.'}
              </Text>
            </View>
          </View>
          <View style={[styles.liveSwitchPill, isLive ? styles.switchOn : styles.switchOff]}>
            <Text style={styles.liveSwitchText}>{isLive ? 'LIVE' : 'CLOSED'}</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* 2. Partner Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'desk' && styles.tabItemActive]}
          onPress={() => setActiveTab('desk')}
        >
          <Text style={[styles.tabText, activeTab === 'desk' && styles.tabTextActive]}>
            ⚡ Desk & Deals
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'enquiries' && styles.tabItemActive]}
          onPress={() => setActiveTab('enquiries')}
        >
          <View style={styles.tabBadgeRow}>
            <Text style={[styles.tabText, activeTab === 'enquiries' && styles.tabTextActive]}>
              📡 Radar Enquiries
            </Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{enquiries.filter((e) => !e.replied).length}</Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'catalog' && styles.tabItemActive]}
          onPress={() => setActiveTab('catalog')}
        >
          <Text style={[styles.tabText, activeTab === 'catalog' && styles.tabTextActive]}>
            📦 Catalog ({catalog.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'chats' && styles.tabItemActive]}
          onPress={() => setActiveTab('chats')}
        >
          <Text style={[styles.tabText, activeTab === 'chats' && styles.tabTextActive]}>
            💬 Live Chats
          </Text>
        </TouchableOpacity>
      </View>

      {/* 3. Tab Content */}
      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 40 }}>
        {activeTab === 'desk' && (
          <View>
            {/* Quick Metrics */}
            <View style={styles.metricsGrid}>
              <View style={styles.metricCard}>
                <Text style={styles.metricNumber}>18</Text>
                <Text style={styles.metricLabel}>Shoppers on Radar</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricNumber}>
                  {enquiries.filter((e) => e.replied).length}
                </Text>
                <Text style={styles.metricLabel}>Quotes Dispatched</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricNumber}>₹4,850</Text>
                <Text style={styles.metricLabel}>Today's Value</Text>
              </View>
            </View>

            {/* Flash Deal Broadcaster */}
            <View style={styles.dealBroadcasterCard}>
              <View style={styles.dealHeaderRow}>
                <View style={styles.dealIconCircle}>
                  <Sparkles size={18} color="#ffffff" />
                </View>
                <View>
                  <Text style={styles.dealCardTitle}>⚡ Broadcast 1-Tap Flash Deal</Text>
                  <Text style={styles.dealCardSub}>
                    Beams instant push notification to customers within 3 km
                  </Text>
                </View>
              </View>

              <View style={styles.dealInputs}>
                <TextInput
                  style={styles.dealTextInput}
                  placeholder="Deal title: e.g. Fresh Paneer & Milk or Special Thali"
                  placeholderTextColor="#94a3b8"
                  value={dealTitle}
                  onChangeText={setDealTitle}
                />
                <View style={styles.discountSelectorRow}>
                  {['FLAT 15% OFF', 'FLAT 20% OFF', 'BUY 1 GET 1', 'EXTRA 10% OFF'].map((d) => (
                    <TouchableOpacity
                      key={d}
                      style={[
                        styles.discountChip,
                        dealDiscount === d && styles.discountChipActive,
                      ]}
                      onPress={() => setDealDiscount(d)}
                    >
                      <Text
                        style={[
                          styles.discountChipText,
                          dealDiscount === d && styles.discountChipTextActive,
                        ]}
                      >
                        {d}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity style={styles.broadcastDealBtn} onPress={handleBroadcastDeal}>
                <Radio size={16} color="#ffffff" />
                <Text style={styles.broadcastDealBtnText}>Broadcast to Radar Shoppers</Text>
              </TouchableOpacity>
            </View>

            {/* GPS Location & Live Radar Beacon */}
            <View style={styles.locationBeaconCard}>
              <View style={styles.beaconHeader}>
                <MapPin size={18} color="#2563eb" />
                <Text style={styles.beaconTitle}>Live Store GPS Beacon</Text>
              </View>
              <Text style={styles.beaconAddress}>
                📍 {store?.addressLine || 'Shop 4, Main Market, Sector 5'}
              </Text>
              <Text style={styles.beaconCoords}>
                Radar GPS: {store?.latitude.toFixed(4)}, {store?.longitude.toFixed(4)}
              </Text>
              <TouchableOpacity
                style={styles.refreshGpsBtn}
                onPress={() => {
                  updateCoordinates(28.5355, 77.3910);
                  Alert.alert('GPS Calibrated', 'Store location locked on hyper-local radar.');
                }}
              >
                <Text style={styles.refreshGpsText}>📍 Calibrate GPS Location</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ENQUIRIES RADAR TAB */}
        {activeTab === 'enquiries' && (
          <View>
            <Text style={styles.sectionHeading}>
              Incoming Reverse Enquiries ({enquiries.length})
            </Text>
            <Text style={styles.sectionSub}>
              Customers actively looking for products or services near you. Reply with your price quote to win the customer!
            </Text>

            {enquiries.map((enq) => (
              <View key={enq.id} style={styles.enquiryCard}>
                <View style={styles.enquiryTop}>
                  <View style={styles.customerRow}>
                    <Text style={styles.customerName}>{enq.customer}</Text>
                    <Text style={styles.customerDist}>• {enq.distance} away</Text>
                  </View>
                  <Text style={styles.timeAgo}>{enq.timeAgo}</Text>
                </View>

                <Text style={styles.enquiryItemTitle}>🛍️ {enq.item}</Text>
                <Text style={styles.enquiryItemDesc}>{enq.desc}</Text>

                {enq.replied ? (
                  <View style={styles.repliedBox}>
                    <CheckCircle2 size={16} color="#16a34a" />
                    <Text style={styles.repliedText}>
                      Quote Sent: {enq.quotedPrice}. Waiting for customer pickup/order.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.quoteActionBox}>
                    <View style={styles.quoteInputWrap}>
                      <Text style={styles.rupeeSymbol}>₹</Text>
                      <TextInput
                        style={styles.quoteInput}
                        placeholder="Quote price (e.g. 199)"
                        placeholderTextColor="#94a3b8"
                        keyboardType="numeric"
                        value={quoteInputs[enq.id] || ''}
                        onChangeText={(val) =>
                          setQuoteInputs((prev) => ({ ...prev, [enq.id]: val }))
                        }
                      />
                    </View>
                    <TouchableOpacity
                      style={styles.sendQuoteBtn}
                      onPress={() => handleSendQuote(enq.id, enq.customer)}
                    >
                      <Send size={14} color="#ffffff" />
                      <Text style={styles.sendQuoteBtnText}>Send Quote</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {/* CATALOG TAB */}
        {activeTab === 'catalog' && (
          <View>
            <View style={styles.catalogTopBar}>
              <Text style={styles.sectionHeading}>In-Store Catalog & Items</Text>
              <TouchableOpacity
                style={styles.addItemBtn}
                onPress={() => setShowAddModal(true)}
              >
                <Plus size={16} color="#ffffff" />
                <Text style={styles.addItemBtnText}>Add Item</Text>
              </TouchableOpacity>
            </View>

            {catalog.map((item) => (
              <View key={item.id} style={styles.catalogRow}>
                <View style={{ flex: 1 }}>
                  <View style={styles.catalogTypeBadgeRow}>
                    <Text style={styles.catalogTypeTag}>
                      {item.type === 'service' ? 'SERVICE' : 'PRODUCT'}
                    </Text>
                    <Text
                      style={[
                        styles.catalogStockTag,
                        item.inStock ? styles.tagInStock : styles.tagOutOfStock,
                      ]}
                    >
                      {item.inStock ? 'IN STOCK' : 'OUT OF STOCK'}
                    </Text>
                  </View>
                  <Text style={styles.catalogTitle}>{item.name}</Text>
                  <View style={styles.priceRow}>
                    <Text style={styles.priceCurrent}>₹{item.price}</Text>
                    {item.mrp && <Text style={styles.priceMrp}>₹{item.mrp}</Text>}
                    {item.unit && <Text style={styles.unitText}>/ {item.unit}</Text>}
                  </View>
                </View>

                <View style={styles.catalogActions}>
                  <TouchableOpacity
                    style={[
                      styles.toggleStockBtn,
                      item.inStock ? styles.btnStockOff : styles.btnStockOn,
                    ]}
                    onPress={() =>
                      setCatalog((prev) =>
                        prev.map((c) => (c.id === item.id ? { ...c, inStock: !c.inStock } : c))
                      )
                    }
                  >
                    <Text style={styles.toggleStockText}>
                      {item.inStock ? 'Mark Out' : 'Mark In'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      setCatalog((prev) => prev.filter((c) => c.id !== item.id))
                    }
                  >
                    <Trash2 size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* LIVE CHATS TAB */}
        {activeTab === 'chats' && (
          <View>
            <Text style={styles.sectionHeading}>Active Customer Conversations</Text>
            <TouchableOpacity
              style={styles.chatListItem}
              onPress={() => setActiveChatCustomer('Priya Verma')}
            >
              <View style={styles.chatUserIcon}>
                <Text style={styles.chatUserInitials}>PV</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.chatListTopRow}>
                  <Text style={styles.chatListName}>Priya Verma</Text>
                  <Text style={styles.chatListTime}>2m ago</Text>
                </View>
                <Text style={styles.chatListPreview} numberOfLines={1}>
                  Hi, is Fortune Sunflower Oil 5L can in stock?
                </Text>
              </View>
              <View style={styles.unreadDot} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.chatListItem}
              onPress={() => setActiveChatCustomer('Rahul Sharma')}
            >
              <View style={[styles.chatUserIcon, { backgroundColor: '#2874f0' }]}>
                <Text style={styles.chatUserInitials}>RS</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.chatListTopRow}>
                  <Text style={styles.chatListName}>Rahul Sharma</Text>
                  <Text style={styles.chatListTime}>1h ago</Text>
                </View>
                <Text style={styles.chatListPreview} numberOfLines={1}>
                  Thanks! Order received at counter.
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* ADD CATALOG ITEM MODAL */}
      <Modal visible={showAddModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeading}>Add New Product or Service</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalTypeSelector}>
              <TouchableOpacity
                style={[
                  styles.typeSelectBtn,
                  newCatType === 'product' && styles.typeSelectBtnActive,
                ]}
                onPress={() => setNewCatType('product')}
              >
                <Text
                  style={[
                    styles.typeSelectText,
                    newCatType === 'product' && styles.typeSelectTextActive,
                  ]}
                >
                  Product Selling
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeSelectBtn,
                  newCatType === 'service' && styles.typeSelectBtnActive,
                ]}
                onPress={() => setNewCatType('service')}
              >
                <Text
                  style={[
                    styles.typeSelectText,
                    newCatType === 'service' && styles.typeSelectTextActive,
                  ]}
                >
                  Service Providing
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Item name (e.g. Basmati Rice 5kg or Haircut)"
              placeholderTextColor="#94a3b8"
              value={newCatName}
              onChangeText={setNewCatName}
            />

            <View style={styles.priceInputRow}>
              <TextInput
                style={[styles.modalInput, { flex: 1 }]}
                placeholder="Selling Price ₹"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                value={newCatPrice}
                onChangeText={setNewCatPrice}
              />
              <TextInput
                style={[styles.modalInput, { flex: 1 }]}
                placeholder="Unit (e.g. 1kg, 1 session)"
                placeholderTextColor="#94a3b8"
                value={newCatUnit}
                onChangeText={setNewCatUnit}
              />
            </View>

            <TouchableOpacity style={styles.saveItemBtn} onPress={handleAddCatalogItem}>
              <Text style={styles.saveItemBtnText}>Save to Store Catalog</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 1-TO-1 CUSTOMER CHAT MODAL */}
      <Modal visible={!!activeChatCustomer} animationType="slide">
        {activeChatCustomer && (
          <SafeAreaView style={styles.chatModalSafe}>
            <View style={styles.chatModalHeader}>
              <View style={styles.chatModalUserInfo}>
                <View style={styles.chatUserIcon}>
                  <Text style={styles.chatUserInitials}>PV</Text>
                </View>
                <View>
                  <Text style={styles.chatModalName}>{activeChatCustomer}</Text>
                  <Text style={styles.chatModalSub}>🟢 Live Socket Connection • 0.4 km away</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setActiveChatCustomer(null)}>
                <X size={22} color="#1e293b" />
              </TouchableOpacity>
            </View>

            {/* Quick Special Quote Generator */}
            <View style={styles.quickQuoteBar}>
              <Text style={styles.quickQuoteLabel}>Quick Send Quote:</Text>
              <TouchableOpacity
                style={styles.quickQuoteChip}
                onPress={() => handleSendOfferInChat('720')}
              >
                <Text style={styles.quickQuoteText}>Quote ₹720</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickQuoteChip}
                onPress={() => handleSendOfferInChat('145')}
              >
                <Text style={styles.quickQuoteText}>Quote ₹145</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickQuoteChip}
                onPress={() => handleSendOfferInChat('Ready for Counter Pickup')}
              >
                <Text style={styles.quickQuoteText}>Ready for Pickup</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.chatModalBody}>
              {chatMessages.map((msg, i) => (
                <View
                  key={i}
                  style={[
                    styles.chatBubble,
                    msg.sender === 'store' ? styles.chatBubbleStore : styles.chatBubbleUser,
                  ]}
                >
                  <Text
                    style={[
                      styles.chatBubbleText,
                      msg.sender === 'store' ? styles.chatTextStore : styles.chatTextUser,
                    ]}
                  >
                    {msg.text}
                  </Text>
                  <Text style={styles.chatBubbleTime}>{msg.time}</Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.chatModalInputRow}>
              <TextInput
                style={styles.chatModalInput}
                placeholder="Reply to customer..."
                placeholderTextColor="#94a3b8"
                value={chatInput}
                onChangeText={setChatInput}
              />
              <TouchableOpacity style={styles.chatModalSendBtn} onPress={handleSendMessage}>
                <Send size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  header: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  storeBranding: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  storeIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#0f172a',
    borderWidth: 1.5,
    borderColor: '#fb641b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  categoryBadge: {
    fontSize: 11,
    color: '#94a3b8',
  },
  exitBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  exitText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '700',
  },
  liveStatusCard: {
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  liveOpenCard: {
    backgroundColor: '#064e3b',
    borderColor: '#059669',
  },
  liveClosedCard: {
    backgroundColor: '#450a0a',
    borderColor: '#dc2626',
  },
  liveStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  dotOpen: {
    backgroundColor: '#34d399',
  },
  dotClosed: {
    backgroundColor: '#f87171',
  },
  liveStatusTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#ffffff',
  },
  liveStatusSub: {
    fontSize: 10,
    color: '#cbd5e1',
    marginTop: 1,
  },
  liveSwitchPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  switchOn: {
    backgroundColor: '#10b981',
  },
  switchOff: {
    backgroundColor: '#ef4444',
  },
  liveSwitchText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
  },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: '#fb641b',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
  },
  tabTextActive: {
    color: '#fb641b',
    fontWeight: '800',
  },
  tabBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countBadge: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
  },
  countBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },

  // Content
  content: {
    flex: 1,
    backgroundColor: '#0b1120',
    padding: 12,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  metricNumber: {
    fontSize: 18,
    fontWeight: '900',
    color: '#38bdf8',
  },
  metricLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94a3b8',
    marginTop: 2,
  },

  dealBroadcasterCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#fb641b',
  },
  dealHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  dealIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fb641b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dealCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  dealCardSub: {
    fontSize: 11,
    color: '#94a3b8',
  },
  dealInputs: {
    marginBottom: 10,
  },
  dealTextInput: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#ffffff',
    marginBottom: 8,
  },
  discountSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  discountChip: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  discountChipActive: {
    backgroundColor: '#fb641b',
    borderColor: '#fb641b',
  },
  discountChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
  },
  discountChipTextActive: {
    color: '#ffffff',
  },
  broadcastDealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fb641b',
    paddingVertical: 10,
    borderRadius: 8,
  },
  broadcastDealBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },

  locationBeaconCard: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  beaconHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  beaconTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  beaconAddress: {
    fontSize: 11,
    color: '#cbd5e1',
    marginTop: 2,
  },
  beaconCoords: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  refreshGpsBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#3b82f6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  refreshGpsText: {
    fontSize: 10,
    color: '#60a5fa',
    fontWeight: '700',
  },

  // Enquiries
  sectionHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  sectionSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginBottom: 12,
    lineHeight: 16,
  },
  enquiryCard: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  enquiryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  customerName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  customerDist: {
    fontSize: 11,
    color: '#38bdf8',
  },
  timeAgo: {
    fontSize: 10,
    color: '#64748b',
  },
  enquiryItemTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#f8fafc',
    marginBottom: 2,
  },
  enquiryItemDesc: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 10,
  },
  repliedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#064e3b',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
  },
  repliedText: {
    color: '#34d399',
    fontSize: 11,
    fontWeight: '700',
  },
  quoteActionBox: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  quoteInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
  },
  rupeeSymbol: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '700',
    marginRight: 4,
  },
  quoteInput: {
    flex: 1,
    fontSize: 13,
    color: '#ffffff',
  },
  sendQuoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fb641b',
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 8,
  },
  sendQuoteBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },

  // Catalog
  catalogTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563eb',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  addItemBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  catalogRow: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#334155',
    flexDirection: 'row',
    alignItems: 'center',
  },
  catalogTypeBadgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  catalogTypeTag: {
    fontSize: 9,
    fontWeight: '800',
    color: '#38bdf8',
    backgroundColor: 'rgba(56,189,248,0.15)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  catalogStockTag: {
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  tagInStock: {
    color: '#34d399',
    backgroundColor: 'rgba(52,211,153,0.15)',
  },
  tagOutOfStock: {
    color: '#f87171',
    backgroundColor: 'rgba(248,113,113,0.15)',
  },
  catalogTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  priceCurrent: {
    fontSize: 13,
    fontWeight: '800',
    color: '#38bdf8',
  },
  priceMrp: {
    fontSize: 11,
    color: '#64748b',
    textDecorationLine: 'line-through',
  },
  unitText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  catalogActions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  toggleStockBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  btnStockOff: {
    backgroundColor: 'rgba(248,113,113,0.2)',
  },
  btnStockOn: {
    backgroundColor: 'rgba(52,211,153,0.2)',
  },
  toggleStockText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
  },

  // Chats
  chatListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    gap: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  chatUserIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fb641b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatUserInitials: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  chatListTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  chatListName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  chatListTime: {
    fontSize: 10,
    color: '#64748b',
  },
  chatListPreview: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#38bdf8',
  },

  // Modal Overlay
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#475569',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  modalTypeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  typeSelectBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  typeSelectBtnActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  typeSelectText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
  },
  typeSelectTextActive: {
    color: '#ffffff',
  },
  modalInput: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#ffffff',
    marginBottom: 10,
  },
  priceInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  saveItemBtn: {
    backgroundColor: '#fb641b',
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  saveItemBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },

  // Chat Modal
  chatModalSafe: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  chatModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  chatModalUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatModalName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  chatModalSub: {
    fontSize: 10,
    color: '#34d399',
    fontWeight: '700',
  },
  quickQuoteBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  quickQuoteLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '700',
  },
  quickQuoteChip: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#fb641b',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  quickQuoteText: {
    fontSize: 10,
    color: '#fb641b',
    fontWeight: '700',
  },
  chatModalBody: {
    flex: 1,
    padding: 14,
    backgroundColor: '#0b1120',
  },
  chatBubble: {
    padding: 10,
    borderRadius: 10,
    marginBottom: 8,
    maxWidth: '80%',
  },
  chatBubbleStore: {
    alignSelf: 'flex-end',
    backgroundColor: '#fb641b',
  },
  chatBubbleUser: {
    alignSelf: 'flex-start',
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  chatBubbleText: {
    fontSize: 13,
    lineHeight: 18,
  },
  chatTextStore: {
    color: '#ffffff',
  },
  chatTextUser: {
    color: '#f8fafc',
  },
  chatBubbleTime: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  chatModalInputRow: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: '#1e293b',
    gap: 8,
    alignItems: 'center',
  },
  chatModalInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    color: '#ffffff',
    backgroundColor: '#0f172a',
  },
  chatModalSendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fb641b',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
