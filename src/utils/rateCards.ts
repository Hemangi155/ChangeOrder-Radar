export interface RateCardItem {
  category: string;
  name: string;
  unit: string;
  materialRate: number;
  labourRate: number;
  totalRate: number;
  sacCode: string;
}

export interface CityRateCard {
  city: string;
  state: string;
  rates: RateCardItem[];
}

export const INDIAN_CITY_RATE_CARDS: Record<string, CityRateCard> = {
  pune: {
    city: 'Pune',
    state: 'Maharashtra',
    rates: [
      {
        category: 'Flooring',
        name: '800x800mm Vitrified Floor Tiling',
        unit: 'sq ft',
        materialRate: 65,
        labourRate: 35,
        totalRate: 100,
        sacCode: '995461',
      },
      {
        category: 'Electrical',
        name: 'Concealed Modular Electrical Point (Copper wiring)',
        unit: 'point',
        materialRate: 950,
        labourRate: 550,
        totalRate: 1500,
        sacCode: '995462',
      },
      {
        category: 'False Ceiling',
        name: 'Gypsum Board False Ceiling with Channel & Screws',
        unit: 'sq ft',
        materialRate: 65,
        labourRate: 45,
        totalRate: 110,
        sacCode: '995468',
      },
      {
        category: 'Painting',
        name: 'Royal Luxury Emulsion with 2 Coat Putty & Primer',
        unit: 'sq ft',
        materialRate: 24,
        labourRate: 18,
        totalRate: 42,
        sacCode: '995465',
      },
      {
        category: 'Plumbing',
        name: 'CPVC Concealed Water Supply Line with Fittings',
        unit: 'rft',
        materialRate: 140,
        labourRate: 80,
        totalRate: 220,
        sacCode: '995461',
      },
      {
        category: 'Civil',
        name: 'AAC Block Masonry (150mm thick with adhesive)',
        unit: 'sq ft',
        materialRate: 75,
        labourRate: 35,
        totalRate: 110,
        sacCode: '995421',
      },
      {
        category: 'Partitions',
        name: '12mm Toughened Glass Office Partition with Slim Profile',
        unit: 'sq ft',
        materialRate: 340,
        labourRate: 140,
        totalRate: 480,
        sacCode: '995468',
      },
    ],
  },
  mumbai: {
    city: 'Mumbai',
    state: 'Maharashtra',
    rates: [
      {
        category: 'Flooring',
        name: '800x800mm Vitrified Floor Tiling',
        unit: 'sq ft',
        materialRate: 75,
        labourRate: 45,
        totalRate: 120,
        sacCode: '995461',
      },
      {
        category: 'Electrical',
        name: 'Concealed Modular Electrical Point (Copper wiring)',
        unit: 'point',
        materialRate: 1100,
        labourRate: 650,
        totalRate: 1750,
        sacCode: '995462',
      },
      {
        category: 'False Ceiling',
        name: 'Gypsum Board False Ceiling with Channel & Screws',
        unit: 'sq ft',
        materialRate: 75,
        labourRate: 50,
        totalRate: 125,
        sacCode: '995468',
      },
      {
        category: 'Painting',
        name: 'Royal Luxury Emulsion with 2 Coat Putty & Primer',
        unit: 'sq ft',
        materialRate: 26,
        labourRate: 22,
        totalRate: 48,
        sacCode: '995465',
      },
      {
        category: 'Plumbing',
        name: 'CPVC Concealed Water Supply Line with Fittings',
        unit: 'rft',
        materialRate: 160,
        labourRate: 95,
        totalRate: 255,
        sacCode: '995461',
      },
      {
        category: 'Partitions',
        name: '12mm Toughened Glass Office Partition with Slim Profile',
        unit: 'sq ft',
        materialRate: 370,
        labourRate: 160,
        totalRate: 530,
        sacCode: '995468',
      },
    ],
  },
  bengaluru: {
    city: 'Bengaluru',
    state: 'Karnataka',
    rates: [
      {
        category: 'Flooring',
        name: '800x800mm Vitrified Floor Tiling',
        unit: 'sq ft',
        materialRate: 70,
        labourRate: 40,
        totalRate: 110,
        sacCode: '995461',
      },
      {
        category: 'Electrical',
        name: 'Concealed Modular Electrical Point (Copper wiring)',
        unit: 'point',
        materialRate: 1000,
        labourRate: 600,
        totalRate: 1600,
        sacCode: '995462',
      },
      {
        category: 'False Ceiling',
        name: 'Gypsum Board False Ceiling with Channel & Screws',
        unit: 'sq ft',
        materialRate: 70,
        labourRate: 45,
        totalRate: 115,
        sacCode: '995468',
      },
      {
        category: 'Painting',
        name: 'Royal Luxury Emulsion with 2 Coat Putty & Primer',
        unit: 'sq ft',
        materialRate: 25,
        labourRate: 20,
        totalRate: 45,
        sacCode: '995465',
      },
      {
        category: 'Partitions',
        name: '12mm Toughened Glass Office Partition with Slim Profile',
        unit: 'sq ft',
        materialRate: 350,
        labourRate: 150,
        totalRate: 500,
        sacCode: '995468',
      },
    ],
  },
  delhi: {
    city: 'Delhi-NCR',
    state: 'Delhi',
    rates: [
      {
        category: 'Flooring',
        name: '800x800mm Vitrified Floor Tiling',
        unit: 'sq ft',
        materialRate: 65,
        labourRate: 38,
        totalRate: 103,
        sacCode: '995461',
      },
      {
        category: 'Electrical',
        name: 'Concealed Modular Electrical Point (Copper wiring)',
        unit: 'point',
        materialRate: 980,
        labourRate: 520,
        totalRate: 1500,
        sacCode: '995462',
      },
      {
        category: 'False Ceiling',
        name: 'Gypsum Board False Ceiling with Channel & Screws',
        unit: 'sq ft',
        materialRate: 65,
        labourRate: 42,
        totalRate: 107,
        sacCode: '995468',
      },
      {
        category: 'Painting',
        name: 'Royal Luxury Emulsion with 2 Coat Putty & Primer',
        unit: 'sq ft',
        materialRate: 22,
        labourRate: 18,
        totalRate: 40,
        sacCode: '995465',
      },
    ],
  },
};
