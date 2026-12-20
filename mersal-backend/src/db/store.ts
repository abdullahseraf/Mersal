import fs from 'fs';
import path from 'path';
import { DatabaseSchema } from '../types';
import { env } from '../config/env';

const DATA_DIR = env.dataDir;
const DB_FILE = path.join(DATA_DIR, 'db.json');

function createSeedData(): DatabaseSchema {
  const now = new Date().toISOString();
  return {
    users: [
      {
        id: 'u-customer-1',
        name: 'أحمد',
        phone: '+963944123456',
        role: 'customer',
        createdAt: now,
      },
      {
        id: 'u-courier-1',
        name: 'أحمد الحموي',
        phone: '+963933112233',
        role: 'courier',
        createdAt: now,
      },
    ],
    couriers: [
      {
        id: 'c1',
        userId: 'u-courier-1',
        name: 'أحمد الحموي',
        rating: 4.9,
        ratingCount: 128,
        completedDeliveries: 128,
        vehicleType: 'motorcycle',
        vehicleModel: 'هونداي 150cc · 2022',
        plateNumber: 'دمشق 482910',
        isOnline: true,
        coverageRadiusKm: 5,
        registrationStatus: 'approved',
        subscriptionPlan: 'monthly',
        subscriptionState: 'active',
        subscriptionStartsAt: now,
        subscriptionExpiresAt: new Date(Date.now() + 12 * 86400 * 1000).toISOString(),
      },
      {
        id: 'c2',
        userId: 'u-courier-2',
        name: 'محمد',
        rating: 4.8,
        ratingCount: 96,
        completedDeliveries: 96,
        vehicleType: 'motorcycle',
        vehicleModel: 'ياماها 125cc · 2021',
        plateNumber: 'دمشق 319402',
        isOnline: true,
        coverageRadiusKm: 10,
        registrationStatus: 'approved',
        subscriptionPlan: 'monthly',
        subscriptionState: 'active',
        subscriptionStartsAt: now,
        subscriptionExpiresAt: new Date(Date.now() + 20 * 86400 * 1000).toISOString(),
      },
      {
        id: 'c3',
        userId: 'u-courier-3',
        name: 'رامي',
        rating: 4.7,
        ratingCount: 74,
        completedDeliveries: 74,
        vehicleType: 'car',
        vehicleModel: 'كيا ريو · 2019',
        plateNumber: 'دمشق 771204',
        isOnline: false,
        coverageRadiusKm: 10,
        registrationStatus: 'approved',
        subscriptionPlan: 'monthly',
        subscriptionState: 'active',
        subscriptionStartsAt: now,
        subscriptionExpiresAt: new Date(Date.now() + 5 * 86400 * 1000).toISOString(),
      },
    ],
    addresses: [
      {
        id: 'a1',
        userId: 'u-customer-1',
        label: 'المنزل',
        area: 'المزة',
        details: 'المزة، فيلات غربية، بناء 14',
        latitude: 33.501,
        longitude: 36.256,
        isDefault: true,
      },
      {
        id: 'a2',
        userId: 'u-customer-1',
        label: 'العمل',
        area: 'أبو رمانة',
        details: 'أبو رمانة، شارع الجلاء، مكتب 3',
        latitude: 33.517,
        longitude: 36.284,
        isDefault: false,
      },
      {
        id: 'a3',
        userId: 'u-customer-1',
        label: 'المستودع',
        area: 'الميدان',
        details: 'الميدان، الجزماتية، مفرق البريد',
        latitude: 33.495,
        longitude: 36.298,
        isDefault: false,
      },
    ],
    orders: [
      {
        id: 'ord-1001',
        customerId: 'u-customer-1',
        courierId: 'c1',
        status: 'in_transit',
        pickupAddress: 'المزة، فيلات غربية',
        dropoffAddress: 'الميدان، الجزماتية',
        recipientName: 'سامي العلي',
        recipientPhone: '+963944123456',
        itemType: 'مستندات',
        itemSize: 'small',
        fragile: false,
        payer: 'sender',
        baseFareSyp: 25000,
        fragileFeeSyp: 0,
        totalPriceSyp: 25000,
        deliveryCode: '854826',
        etaMinutes: 8,
        createdAt: now,
        updatedAt: now,
      },
    ],
    notifications: [
      {
        id: 'n1',
        userId: 'u-customer-1',
        title: 'المندوب في الطريق للاستلام',
        body: 'أحمد الحموي قبل طلبك وهو متجه الآن إلى نقطة الاستلام.',
        type: 'order',
        unread: true,
        createdAt: now,
      },
      {
        id: 'n2',
        userId: 'u-customer-1',
        title: 'مرحباً بك في مرسال',
        body: 'تم تفعيل حسابك بنجاح، يمكنك الآن إرسال واستقبال الأغراض في دمشق.',
        type: 'document',
        unread: false,
        createdAt: now,
      },
    ],
    complaints: [],
    favoritesByUser: {
      'u-customer-1': ['c1', 'c2', 'c3'],
    },
    otps: [],
  };
}

function emptyData(): DatabaseSchema {
  return {
    users: [],
    couriers: [],
    addresses: [],
    orders: [],
    notifications: [],
    complaints: [],
    favoritesByUser: {},
    otps: [],
  };
}

class JsonStore {
  private data: DatabaseSchema;

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      this.data = JSON.parse(raw) as DatabaseSchema;
      // OTPs from older versions stored the plain code: drop them all.
      this.data.otps = [];
    } else {
      // Demo accounts and data only outside production.
      this.data = env.isProduction ? emptyData() : createSeedData();
    }
    this.save();
  }

  read(): DatabaseSchema {
    return this.data;
  }

  /** Atomic write: a crash mid-write can no longer corrupt db.json. */
  save(): void {
    const tmp = `${DB_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  }
}

export const db = new JsonStore();
